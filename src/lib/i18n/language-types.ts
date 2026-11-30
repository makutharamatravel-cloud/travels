export type LanguageKind = "native" | "translate";

export type LanguageDefinition = {
  code: string;
  googleCode: string;
  nativeLabel: string;
  englishLabel: string;
  flag: string;
  kind: LanguageKind;
};