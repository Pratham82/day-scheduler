export interface Section {
  id: string;
  label: string;
  color: string;
}

export interface Session {
  id: string;
  sectionId: string;
  startHour: number;
  endHour: number;
}
