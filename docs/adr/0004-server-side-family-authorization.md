# Server-side family authorization

Data-bearing routes authorize the signed session against the requested **Family** or **Child profile** on the server. Path and body IDs, and client-supplied transaction status fields, are never treated as authority. Client checks are presentation only; every child-account mutation must prove guardian-family ownership or an authorized child-self action.
