CREATE TABLE courses (
  level             text PRIMARY KEY CHECK (level IN ('N5', 'N4', 'N3', 'N2')),
  fee_inr           integer NOT NULL CHECK (fee_inr >= 0),
  format            text NOT NULL,
  requirement       text NOT NULL,
  days              text NOT NULL,
  days_note         text NOT NULL DEFAULT '',
  start_time        text NOT NULL,  -- HH:MM in IST; JST is derived from it
  end_time          text NOT NULL,
  start_date        date NOT NULL,
  ends              text NOT NULL,
  summary           text NOT NULL,
  outcome           text NOT NULL,
  teacher_name      text NOT NULL DEFAULT '',
  teacher_name_ja   text NOT NULL DEFAULT '',
  teacher_note      text NOT NULL DEFAULT '',
  registration_open boolean NOT NULL DEFAULT true,
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE voices (
  id        integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name      text NOT NULL,
  level     text CHECK (level IN ('N5', 'N4', 'N3', 'N2')),  -- null: former student
  batch     text NOT NULL DEFAULT '',
  quote     text NOT NULL,
  featured  boolean NOT NULL DEFAULT false,
  published boolean NOT NULL DEFAULT true,
  position  integer NOT NULL DEFAULT 0
);

CREATE TABLE registrations (
  id            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name          text NOT NULL,
  phone         text NOT NULL,
  email         text NOT NULL DEFAULT '',
  age           integer NOT NULL,
  level         text NOT NULL REFERENCES courses (level),
  goal          text NOT NULL,
  source        text NOT NULL,
  message       text NOT NULL DEFAULT '',
  status        text NOT NULL DEFAULT 'new'
                CHECK (status IN ('new', 'contacted', 'trial', 'enrolled', 'closed')),
  notes         text NOT NULL DEFAULT '',
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX registrations_created_at ON registrations (created_at DESC);

CREATE TABLE messages (
  id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name       text NOT NULL,
  contact    text NOT NULL,  -- an email address or a WhatsApp number
  message    text NOT NULL,
  handled    boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX messages_created_at ON messages (created_at DESC);

CREATE TABLE rate_limits (
  key        text PRIMARY KEY,
  count      integer NOT NULL,
  expires_at timestamptz NOT NULL
);
