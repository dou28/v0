-- ============================================================================
-- Module Recherche véhicules d'occasion
-- Tables : occasion_cars, occasion_favorites, occasion_search_alerts, occasion_price_history
-- ============================================================================

-- occasion_cars : véhicules d'occasion (scope par organisation)
CREATE TABLE IF NOT EXISTS occasion_cars (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  make TEXT NOT NULL,
  model TEXT NOT NULL,
  year INT NOT NULL CHECK (year >= 1990 AND year <= 2100),
  engine_size TEXT,
  engine_label TEXT,
  power_cv INT,
  fuel TEXT DEFAULT 'Diesel',
  transmission TEXT CHECK (transmission IN ('BVA', 'BVM', 'Autre')),
  mileage INT NOT NULL CHECK (mileage >= 0),
  price INT NOT NULL CHECK (price >= 0),
  reliability_score INT CHECK (reliability_score >= 0 AND reliability_score <= 100),
  is_first_hand BOOLEAN DEFAULT false,
  maintenance_book BOOLEAN DEFAULT false,
  is_france_origin BOOLEAN DEFAULT true,
  vin TEXT,
  city TEXT,
  zip_code TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_occasion_cars_org ON occasion_cars(organization_id);
CREATE INDEX IF NOT EXISTS idx_occasion_cars_make ON occasion_cars(make);
CREATE INDEX IF NOT EXISTS idx_occasion_cars_model ON occasion_cars(model);
CREATE INDEX IF NOT EXISTS idx_occasion_cars_reliability ON occasion_cars(reliability_score);
CREATE INDEX IF NOT EXISTS idx_occasion_cars_price ON occasion_cars(price);
CREATE INDEX IF NOT EXISTS idx_occasion_cars_year ON occasion_cars(year);

-- occasion_favorites : favoris utilisateur (many-to-many user <-> car)
CREATE TABLE IF NOT EXISTS occasion_favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  car_id UUID NOT NULL REFERENCES occasion_cars(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, car_id)
);

CREATE INDEX IF NOT EXISTS idx_occasion_favorites_user ON occasion_favorites(user_id);
CREATE INDEX IF NOT EXISTS idx_occasion_favorites_car ON occasion_favorites(car_id);

-- occasion_search_alerts : alertes de recherche sauvegardées
CREATE TABLE IF NOT EXISTS occasion_search_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  filters JSONB NOT NULL DEFAULT '{}',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_occasion_search_alerts_user ON occasion_search_alerts(user_id);
CREATE INDEX IF NOT EXISTS idx_occasion_search_alerts_org ON occasion_search_alerts(organization_id);

-- occasion_price_history : historique des prix pour badge "baisse de prix"
CREATE TABLE IF NOT EXISTS occasion_price_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  car_id UUID NOT NULL REFERENCES occasion_cars(id) ON DELETE CASCADE,
  price INT NOT NULL CHECK (price >= 0),
  recorded_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_occasion_price_history_car ON occasion_price_history(car_id);

-- RLS occasion_cars : voir/modifier les voitures de ses organisations
ALTER TABLE occasion_cars ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "occasion_cars_select" ON occasion_cars;
CREATE POLICY "occasion_cars_select" ON occasion_cars FOR SELECT USING (
  organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS "occasion_cars_insert" ON occasion_cars;
CREATE POLICY "occasion_cars_insert" ON occasion_cars FOR INSERT WITH CHECK (
  organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid() AND role IN ('admin', 'creator', 'member'))
);

DROP POLICY IF EXISTS "occasion_cars_update" ON occasion_cars;
CREATE POLICY "occasion_cars_update" ON occasion_cars FOR UPDATE USING (
  organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS "occasion_cars_delete" ON occasion_cars;
CREATE POLICY "occasion_cars_delete" ON occasion_cars FOR DELETE USING (
  organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid() AND role IN ('admin', 'creator'))
);

-- RLS occasion_favorites : chaque user voit/modifie ses favoris
ALTER TABLE occasion_favorites ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "occasion_favorites_all" ON occasion_favorites;
CREATE POLICY "occasion_favorites_all" ON occasion_favorites FOR ALL USING (user_id = auth.uid());

-- RLS occasion_search_alerts
ALTER TABLE occasion_search_alerts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "occasion_search_alerts_all" ON occasion_search_alerts;
CREATE POLICY "occasion_search_alerts_all" ON occasion_search_alerts FOR ALL USING (user_id = auth.uid());

-- RLS occasion_price_history : lecture via les cars (même visibilité que occasion_cars)
ALTER TABLE occasion_price_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "occasion_price_history_select" ON occasion_price_history;
CREATE POLICY "occasion_price_history_select" ON occasion_price_history FOR SELECT USING (
  car_id IN (SELECT id FROM occasion_cars WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()))
);

DROP POLICY IF EXISTS "occasion_price_history_insert" ON occasion_price_history;
CREATE POLICY "occasion_price_history_insert" ON occasion_price_history FOR INSERT WITH CHECK (
  car_id IN (SELECT id FROM occasion_cars WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()))
);
