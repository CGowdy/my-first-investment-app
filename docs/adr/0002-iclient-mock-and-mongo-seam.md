# IClient mock and Mongo seam

Browser data access goes through an `IClient` facade with `MockClient` and `MongoDbClient` implementations so deterministic tests and the public portfolio demo can run without Mongo while production-backed paths share the same operation surface. Keep mock and Mongo behavior aligned; prefer pushing the seam toward application-level ports over encoding transport details in the UI.
