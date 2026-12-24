-- 003 copied nothing because its condition was inverted. `body` still holds the text.
UPDATE notes SET content = body WHERE content IS NULL;
