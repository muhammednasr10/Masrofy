-- Allow using custody balances as funding for a normal expense
-- (e.g. subscription 1000 = 500 personal + 500 from person X custody).
-- Cash leaves via the expense transaction; this only reduces the custody claim.
-- Safe to run more than once in the Supabase SQL editor.

alter table public.custody_movements
  drop constraint if exists custody_movements_kind_check;

alter table public.custody_movements
  add constraint custody_movements_kind_check
  check (
    kind in (
      'receive',
      'allocate',
      'return',
      'transfer_out',
      'transfer_in',
      'adjust',
      'spend'
    )
  );
