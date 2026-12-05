export type GuestFeedbackRow = {
  id: string;
  createdAt: string;
  tourSlug: string;
  rating: number;
  name: string;
  body: string;
  status: string;
};

export type GuestFeedbackAdminRow = GuestFeedbackRow & {
  email: string;
  tourDate: string;
  locale: string;
};

export type GuestFeedbackDeleteKey = { id: string; createdAt: string };

export function feedbackRowKey(id: string, createdAt: string): string {
  return `${id.trim()}::${createdAt.trim()}`;
}