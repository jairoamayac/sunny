#![no_std]
//! SunnyVault: a share-based savings vault for USDC (ERC-4626 style) that idle payment balances
//! sit in until a QR has to be paid.
//!
//! - `deposit` mints shares, `withdraw` burns them; the share price only goes up.
//! - Yield enters through `harvest`, called by the strategy keeper. On testnet the keeper mirrors
//!   the live supply rate of Blend's USDC reserve (read on-chain) and pays it from a reserve,
//!   because Blend's testnet pool lends a different USDC than the Circle USDC Gaian settles in.
//!   On mainnet both are Circle USDC and the keeper supplies to Blend directly.
//!
//! Security (Stellar smart-contract skill checklist): every address that loses value re-auths,
//! inputs are range-checked, math is checked, a virtual share offset blocks the first-depositor
//! inflation attack, balances are re-read after transfers, and storage TTLs are bumped.
use soroban_sdk::{contract, contracterror, contractevent, contractimpl, contracttype, panic_with_error, token, Address, Env};

const LEDGERS_DAY: u32 = 17_280;
const TTL_MIN: u32 = 7 * LEDGERS_DAY;
const TTL_MAX: u32 = 30 * LEDGERS_DAY;
/// Virtual shares/assets (OpenZeppelin ERC-4626 offset) so a donation cannot inflate the price.
const V_SHARES: i128 = 1_000;
const V_ASSETS: i128 = 1;
/// Sanity cap on the APR a keeper may report: 50 %.
const MAX_APR_BPS: u32 = 5_000;

#[contracttype]
enum Key {
    Admin,
    Keeper,
    Asset,
    TotalShares,
    Managed,
    AprBps,
    LastHarvest,
    Shares(Address),
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum VaultError {
    BadAmount = 1,
    InsufficientShares = 2,
    BadApr = 3,
    ZeroShares = 4,
    TransferShort = 5,
}

#[contractevent]
pub struct Deposit { #[topic] pub owner: Address, pub assets: i128, pub shares: i128 }
#[contractevent]
pub struct Withdraw { #[topic] pub owner: Address, pub to: Address, pub assets: i128, pub shares: i128 }
#[contractevent]
pub struct Harvest { pub assets: i128, pub apr_bps: u32, pub total_assets: i128 }

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Position { pub shares: i128, pub assets: i128 }

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Stats { pub total_assets: i128, pub total_shares: i128, pub apr_bps: u32, pub last_harvest: u64, pub asset: Address }

fn bump(env: &Env) { env.storage().instance().extend_ttl(TTL_MIN, TTL_MAX); }
fn get_i(env: &Env, k: &Key) -> i128 { env.storage().instance().get(k).unwrap_or(0) }
fn shares_of(env: &Env, who: &Address) -> i128 {
    let k = Key::Shares(who.clone());
    let v = env.storage().persistent().get(&k).unwrap_or(0);
    if v > 0 { env.storage().persistent().extend_ttl(&k, TTL_MIN, TTL_MAX); }
    v
}
fn set_shares(env: &Env, who: &Address, v: i128) {
    let k = Key::Shares(who.clone());
    if v == 0 { env.storage().persistent().remove(&k); } else {
        env.storage().persistent().set(&k, &v);
        env.storage().persistent().extend_ttl(&k, TTL_MIN, TTL_MAX);
    }
}
fn asset(env: &Env) -> token::Client<'_> {
    let a: Address = env.storage().instance().get(&Key::Asset).unwrap();
    token::Client::new(env, &a)
}
/// Assets the vault accounts for. Tracked internally (not the raw token balance) so an
/// unsolicited transfer cannot move the share price.
fn managed(env: &Env) -> i128 { get_i(env, &Key::Managed) }
fn to_shares(env: &Env, assets: i128, round_up: bool) -> i128 {
    let num = assets.checked_mul(get_i(env, &Key::TotalShares).checked_add(V_SHARES).unwrap()).unwrap();
    let den = managed(env).checked_add(V_ASSETS).unwrap();
    if round_up { (num + den - 1) / den } else { num / den }
}
fn to_assets(env: &Env, shares: i128) -> i128 {
    shares.checked_mul(managed(env).checked_add(V_ASSETS).unwrap()).unwrap()
        / get_i(env, &Key::TotalShares).checked_add(V_SHARES).unwrap()
}
/// Pull `amount` from `from` and check the vault really received it.
fn pull(env: &Env, from: &Address, amount: i128) {
    let t = asset(env);
    let me = env.current_contract_address();
    let before = t.balance(&me);
    t.transfer(from, &me, &amount);
    if t.balance(&me) - before != amount { panic_with_error!(env, VaultError::TransferShort); }
}

#[contract]
pub struct SunnyVault;

#[contractimpl]
impl SunnyVault {
    pub fn __constructor(env: Env, admin: Address, keeper: Address, asset: Address) {
        let s = env.storage().instance();
        s.set(&Key::Admin, &admin);
        s.set(&Key::Keeper, &keeper);
        s.set(&Key::Asset, &asset);
        s.set(&Key::TotalShares, &0i128);
        s.set(&Key::Managed, &0i128);
        s.set(&Key::AprBps, &0u32);
        s.set(&Key::LastHarvest, &env.ledger().timestamp());
        bump(&env);
    }

    pub fn set_keeper(env: Env, keeper: Address) {
        let admin: Address = env.storage().instance().get(&Key::Admin).unwrap();
        admin.require_auth();
        env.storage().instance().set(&Key::Keeper, &keeper);
        bump(&env);
    }

    /// Put `assets` of `from` to work. Returns the shares minted.
    pub fn deposit(env: Env, from: Address, assets: i128) -> i128 {
        from.require_auth();
        if assets <= 0 { panic_with_error!(&env, VaultError::BadAmount); }
        let shares = to_shares(&env, assets, false);
        if shares <= 0 { panic_with_error!(&env, VaultError::ZeroShares); }
        pull(&env, &from, assets);
        let s = env.storage().instance();
        s.set(&Key::TotalShares, &get_i(&env, &Key::TotalShares).checked_add(shares).unwrap());
        s.set(&Key::Managed, &managed(&env).checked_add(assets).unwrap());
        set_shares(&env, &from, shares_of(&env, &from).checked_add(shares).unwrap());
        bump(&env);
        Deposit { owner: from, assets, shares }.publish(&env);
        shares
    }

    /// Take exactly `assets` out of `owner`'s position and send them to `to` (e.g. straight to the
    /// merchant's payout address). Returns the shares burned (rounded up, in the vault's favour).
    pub fn withdraw(env: Env, owner: Address, to: Address, assets: i128) -> i128 {
        owner.require_auth();
        if assets <= 0 { panic_with_error!(&env, VaultError::BadAmount); }
        let shares = to_shares(&env, assets, true);
        Self::exit(&env, owner, to, assets, shares);
        shares
    }

    /// Burn `shares` and send what they are worth to `to`. Returns the assets paid.
    pub fn redeem(env: Env, owner: Address, to: Address, shares: i128) -> i128 {
        owner.require_auth();
        if shares <= 0 { panic_with_error!(&env, VaultError::BadAmount); }
        let assets = to_assets(&env, shares);
        if assets <= 0 { panic_with_error!(&env, VaultError::BadAmount); }
        Self::exit(&env, owner, to, assets, shares);
        assets
    }

    /// Strategy keeper adds realised yield; the share price rises for every holder.
    pub fn harvest(env: Env, assets: i128, apr_bps: u32) {
        let keeper: Address = env.storage().instance().get(&Key::Keeper).unwrap();
        keeper.require_auth();
        if assets <= 0 { panic_with_error!(&env, VaultError::BadAmount); }
        if apr_bps > MAX_APR_BPS { panic_with_error!(&env, VaultError::BadApr); }
        pull(&env, &keeper, assets);
        let s = env.storage().instance();
        let total = managed(&env).checked_add(assets).unwrap();
        s.set(&Key::Managed, &total);
        s.set(&Key::AprBps, &apr_bps);
        s.set(&Key::LastHarvest, &env.ledger().timestamp());
        bump(&env);
        Harvest { assets, apr_bps, total_assets: total }.publish(&env);
    }

    pub fn position(env: Env, owner: Address) -> Position {
        let shares = shares_of(&env, &owner);
        Position { shares, assets: to_assets(&env, shares) }
    }

    pub fn stats(env: Env) -> Stats {
        let s = env.storage().instance();
        Stats {
            total_assets: managed(&env),
            total_shares: get_i(&env, &Key::TotalShares),
            apr_bps: s.get(&Key::AprBps).unwrap_or(0),
            last_harvest: s.get(&Key::LastHarvest).unwrap_or(0),
            asset: s.get(&Key::Asset).unwrap(),
        }
    }
}

impl SunnyVault {
    fn exit(env: &Env, owner: Address, to: Address, assets: i128, shares: i128) {
        let have = shares_of(env, &owner);
        if shares > have { panic_with_error!(env, VaultError::InsufficientShares); }
        let s = env.storage().instance();
        s.set(&Key::TotalShares, &get_i(env, &Key::TotalShares).checked_sub(shares).unwrap());
        s.set(&Key::Managed, &managed(env).checked_sub(assets).unwrap());
        set_shares(env, &owner, have - shares);
        asset(env).transfer(&env.current_contract_address(), &to, &assets);
        bump(env);
        Withdraw { owner, to, assets, shares }.publish(env);
    }
}

#[cfg(test)]
mod test;
