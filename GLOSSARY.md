# Family Financial Learning Simulator

Shared vocabulary for My First Investment App: a family financial-learning simulator where guardians administer child profiles and children practice saving, growth, budgeting, and purchase requests with **simulated** money only.

## People and ownership

**Family**:
The ownership and authorization boundary that groups **Guardian**s and **Child profile**s.
_Avoid_: Household (unless deliberately renaming product-wide), tenant

**Guardian**:
An adult who administers a **Family**, manages **Child profile**s, and approves or declines **Purchase request**s.
_Avoid_: Admin (except UI chrome), parent alone when “guardian” is the product term — existing code still uses `ParentAccount`

**Child profile**:
A child-facing identity owned by a **Family**, with its own login and **Account**.
_Avoid_: Kid user, minor account as the primary product term — existing code still uses `ChildAccount`

## Money and ledger

**Account**:
A simulated store of value for a **Child profile**. Balances are practice numbers, not custodied funds.
_Avoid_: Wallet, bank account, brokerage account

**Transaction**:
An immutable explanation of a balance change or of a requested change, including reason, time, and (when settled) before and after balance context (`originalBalance` / `finalBalance`). Pending **Purchase request**s omit settlement balances until approval.
_Avoid_: Event (unless discussing domain events), journal entry as the primary product term

**Purchase request**:
A child's proposal to spend a specific amount from an **Account** for a stated reason; a **Guardian** approves or declines it.
_Avoid_: Spend request, checkout, order

**Growth rule**:
A clearly labeled simulation that changes an **Account** over time (MVP: one guardian-chosen annual percentage rate with daily compounding).
_Avoid_: Interest product, APY promise, investment return — existing code still uses `interest`

**Goal / bucket**:
An optional allocation of simulated funds such as Save, Spend, Give, or a named purchase goal.
_Avoid_: Envelope (unless deliberately adopting envelope budgeting language), category alone when a named goal is meant

## Learning surfaces

**Pretend Zone**:
A long-term what-if projection of saving, spending, or waiting that uses the same daily-compounding formula as the **Growth rule** but never writes **Account** or **Transaction** data.
_Avoid_: Forecast that implies persistence, investment simulator as a separate product surface

## Code names still in flight

Product docs prefer the terms above. Existing TypeScript types and routes still use names such as `ParentAccount`, `ChildAccount`, and `interest`; migrate deliberately rather than renaming piecemeal.
