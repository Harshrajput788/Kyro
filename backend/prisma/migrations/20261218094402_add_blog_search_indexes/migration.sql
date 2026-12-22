CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS blog_description_trgm_idx
ON public."Blog" USING GIN ("description" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS blog_title_trgm_idx
ON public."Blog" USING GIN ("title" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS tag_name_trgm_idx
ON public."Tag" USING GIN ("name" gin_trgm_ops);
