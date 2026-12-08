# Portfolio deployment uses MockClient session storage

The public portfolio deployment deliberately selects `MockClient`, serializing fictional state and session to browser `sessionStorage` so each visitor is isolated, refreshes in the same tab survive, and an explicit reset is available without MongoDB credentials. This is a showcase boundary, not a substitute for server-backed multi-family persistence.
