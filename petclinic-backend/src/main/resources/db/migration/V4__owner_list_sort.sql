-- Owners grid (#25): sort by name or city, accent-aware, paged by an index rather than a full sort.
-- The DB is C.UTF-8 (byte order), which put Śliwiński after Wensleydale.
ALTER TABLE owners
    ALTER COLUMN first_name TYPE TEXT COLLATE "und-x-icu",
    ALTER COLUMN last_name  TYPE TEXT COLLATE "und-x-icu",
    ALTER COLUMN city       TYPE TEXT COLLATE "und-x-icu";

CREATE INDEX owners_name_idx ON owners (last_name, first_name, id);
CREATE INDEX owners_city_idx ON owners (city, last_name, first_name, id);
-- LIKE 'prefix%' cannot use an ICU-collated index
CREATE INDEX owners_last_name_prefix_idx ON owners (last_name COLLATE "C" text_pattern_ops);
