# Lazy simulated growth settlement

A **Guardian** chooses one annual percentage **Growth rule** per child **Account**. Growth compounds once per completed 24-hour UTC period, rounds credited amounts to cents, and settles lazily on authenticated account reads or immediately before balance mutations—never via schedulers or background jobs for inactive accounts. Multiple idle days collapse into one explanatory growth **Transaction**; principal-changing commands checkpoint at mutation time so a new principal is never applied retroactively.
