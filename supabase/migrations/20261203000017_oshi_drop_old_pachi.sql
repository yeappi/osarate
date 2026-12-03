-- 古いパチ屋（1回転ずつ DB で抽選する方式）を片付ける。遊び場は /api/play と oshi_play_units に移った（SPEC §19-53・§19-55）
-- 貸し出し・精算・景品交換（oshi_pachi_lend / cashout / exchange …）とコインの残高はそのまま使う
drop function if exists public.oshi_pachi_spin(uuid, smallint, int);
drop function if exists public._oshi_pachi_setting(smallint, date);
drop table if exists public.oshi_pachi_secret;
drop table if exists public.oshi_pachi_daily;
drop table if exists public.oshi_pachi_machines;
delete from public.oshi_settings where key in ('pachi_spin_cost', 'pachi_max_spins_per_request', 'pachi_setting_weights', 'pachi_settings_table');
