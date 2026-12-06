export type ProfileAddonTrial = {
  user_id: string;
  feature_key: string;
  started_at: string;
  ends_at: string;
  created_at?: string;
};

export function isTrialActive(trial: ProfileAddonTrial | null | undefined, now = new Date()) {
  if (!trial) {
    return false;
  }
  return new Date(trial.ends_at).getTime() > now.getTime();
}

export function activeTrialFeatureKeys(
  trials: ProfileAddonTrial[],
  now = new Date(),
): Set<string> {
  return new Set(
    trials.filter((trial) => isTrialActive(trial, now)).map((trial) => trial.feature_key),
  );
}
