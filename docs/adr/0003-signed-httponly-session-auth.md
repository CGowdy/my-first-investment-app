# Signed HttpOnly session authentication

Authentication uses bcrypt password hashes and a server-issued, signed, expiring HttpOnly session cookie restored into React through the selected data client. Browser storage is not session authority, and account DTOs must not contain password material. Prototype password-accept policies remain temporary and must be redesigned before public or multi-family use; do not reintroduce plaintext-password patterns.
