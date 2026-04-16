-- Initial database setup for Campaign Platform
-- This runs automatically on first Docker initialization

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- For full-text search

-- Create indexes helper
CREATE OR REPLACE FUNCTION create_index_if_not_exists(index_name TEXT, table_name TEXT, columns TEXT) 
RETURNS void AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = index_name) THEN
    EXECUTE 'CREATE INDEX ' || index_name || ' ON ' || table_name || ' (' || columns || ')';
  END IF;
END;
$$ LANGUAGE plpgsql;
