-- Which version of the documents the person agreed to (Z-12, Z-13). The date is users.consent_at.
ALTER TABLE users ADD COLUMN consent_version text;
