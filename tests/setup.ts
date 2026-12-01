/**
 * Les tests utilisent une base PostgreSQL de test (jamais la vraie base).
 * Par défaut : postgres://jarvis:jarvis@localhost:5432/jarvis_test
 */
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgres://jarvis:jarvis@localhost:5432/jarvis_test";
process.env.JARVIS_SESSION_SECRET ??= "test-secret-test-secret-test-secret-123";
process.env.JARVIS_TIMEZONE ??= "Africa/Casablanca";
