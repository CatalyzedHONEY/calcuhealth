CREATE TYPE "public"."appointment_status" AS ENUM (
  'scheduled',
  'checked_in',
  'in_consultation',
  'completed',
  'cancelled',
  'no_show'
);
