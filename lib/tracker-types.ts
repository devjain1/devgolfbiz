export type TrackerLesson = {
  id: string;
  date: string;
  student: string;
  type: string;
  price: number;
  minutes: number;
  paid: boolean;
  method: string;
  notes: string;
  booking_id: string | null;
  created_at: string;
  updated_at: string;
};

export type TrackerCost = {
  id: string;
  date: string;
  category: string;
  amount: number;
  note: string;
  created_at: string;
  updated_at: string;
};

export type TrackerData = {
  lessons: TrackerLesson[];
  costs: TrackerCost[];
};
