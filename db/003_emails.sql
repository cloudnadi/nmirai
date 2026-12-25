-- Agreed to hear about new batches and offers. Class and exam notices don't need it.
ALTER TABLE registrations ADD COLUMN offers_ok boolean NOT NULL DEFAULT false;

CREATE TABLE emails (
  id            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kind          text NOT NULL CHECK (kind IN ('notice', 'offer')),
  subject       text NOT NULL,
  body          text NOT NULL,
  level         text NOT NULL DEFAULT '',  -- empty: every course
  status        text NOT NULL DEFAULT '',  -- empty: everyone who isn't closed
  state         text NOT NULL DEFAULT 'draft' CHECK (state IN ('draft', 'sending', 'sent')),
  problem       text NOT NULL DEFAULT '',  -- why the last attempt stopped early
  claimed_until timestamptz,               -- keeps two attempts from running at once
  created_at    timestamptz NOT NULL DEFAULT now(),
  sent_at       timestamptz
);

-- Fixed when sending starts, so an interrupted send carries on with the same people.
CREATE TABLE email_recipients (
  token           uuid PRIMARY KEY DEFAULT gen_random_uuid(),  -- the unsubscribe link
  email_id        integer NOT NULL REFERENCES emails (id) ON DELETE CASCADE,
  registration_id integer NOT NULL REFERENCES registrations (id) ON DELETE CASCADE,
  batch           integer NOT NULL,
  name            text NOT NULL,
  address         text NOT NULL,
  state           text NOT NULL DEFAULT 'waiting' CHECK (state IN ('waiting', 'sent', 'failed')),
  problem         text NOT NULL DEFAULT '',
  UNIQUE (email_id, address)
);
CREATE INDEX email_recipients_registration ON email_recipients (registration_id);

CREATE TABLE unsubscribes (
  address    text PRIMARY KEY,                -- lower case
  everything boolean NOT NULL DEFAULT false,  -- false: offers only
  created_at timestamptz NOT NULL DEFAULT now()
);
