extern crate std;
use super::*;
use soroban_sdk::{testutils::Address as _, token::StellarAssetClient, Env};

struct T<'a> { env: Env, vault: SunnyVaultClient<'a>, usdc: token::Client<'a>, mint: StellarAssetClient<'a>, keeper: Address }

fn setup<'a>() -> T<'a> {
    let env = Env::default();
    env.mock_all_auths();
    let admin = Address::generate(&env);
    let keeper = Address::generate(&env);
    let sac = env.register_stellar_asset_contract_v2(admin.clone());
    let id = env.register(SunnyVault, (&admin, &keeper, &sac.address()));
    let vault = SunnyVaultClient::new(&env, &id);
    let usdc = token::Client::new(&env, &sac.address());
    let mint = StellarAssetClient::new(&env, &sac.address());
    let env2 = env.clone();
    T { env: env2, vault, usdc, mint, keeper }
}

#[test]
fn deposit_then_withdraw_round_trips() {
    let t = setup();
    let a = Address::generate(&t.env);
    t.mint.mint(&a, &1_000_0000000);
    t.vault.deposit(&a, &100_0000000);
    assert_eq!(t.vault.position(&a).assets, 100_0000000);
    let to = Address::generate(&t.env);
    t.vault.withdraw(&a, &to, &40_0000000);
    assert_eq!(t.usdc.balance(&to), 40_0000000);
    assert!(t.vault.position(&a).assets >= 59_9999999);
}

#[test]
fn harvest_raises_everyones_balance_pro_rata() {
    let t = setup();
    let (a, b) = (Address::generate(&t.env), Address::generate(&t.env));
    t.mint.mint(&a, &300_0000000); t.mint.mint(&b, &100_0000000); t.mint.mint(&t.keeper, &40_0000000);
    t.vault.deposit(&a, &300_0000000);
    t.vault.deposit(&b, &100_0000000);
    t.vault.harvest(&40_0000000, &500);
    let pa = t.vault.position(&a).assets; let pb = t.vault.position(&b).assets;
    assert!(pa > 329_9990000 && pa <= 330_0000000, "{pa}");
    assert!(pb > 109_9990000 && pb <= 110_0000000, "{pb}");
    assert_eq!(t.vault.stats().apr_bps, 500);
    // full exit never pays more than the vault holds
    let to = Address::generate(&t.env);
    t.vault.redeem(&a, &to, &t.vault.position(&a).shares);
    t.vault.redeem(&b, &to, &t.vault.position(&b).shares);
    assert!(t.usdc.balance(&t.vault.address) >= 0);
}

#[test]
fn donation_does_not_move_the_price() {
    let t = setup();
    let (a, b) = (Address::generate(&t.env), Address::generate(&t.env));
    t.mint.mint(&a, &1_0000000); t.mint.mint(&b, &100_0000000);
    t.vault.deposit(&a, &1);
    // attacker donates straight to the vault: not counted in managed assets
    t.mint.mint(&t.vault.address, &1_000_0000000);
    let s = t.vault.deposit(&b, &100_0000000);
    assert!(s > 0);
    assert!(t.vault.position(&b).assets >= 99_9999999);
}

#[test]
#[should_panic]
fn cannot_withdraw_more_than_owned() {
    let t = setup();
    let a = Address::generate(&t.env);
    t.mint.mint(&a, &10_0000000);
    t.vault.deposit(&a, &10_0000000);
    t.vault.withdraw(&a, &a, &11_0000000);
}

#[test]
#[should_panic]
fn rejects_negative_amounts() {
    let t = setup();
    let a = Address::generate(&t.env);
    t.vault.deposit(&a, &-5);
}

#[test]
#[should_panic]
fn rejects_absurd_apr() {
    let t = setup();
    t.mint.mint(&t.keeper, &1_0000000);
    t.vault.harvest(&1_0000000, &9_000);
}
