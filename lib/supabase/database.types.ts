export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          nickname: string;
          created_at: string;
        };
        Insert: never;
        Update: {
          nickname?: string;
        };
        Relationships: [];
      };
      hunts: {
        Row: {
          id: string;
          creator_id: string;
          title: string;
          district: string;
          clue: string;
          description: string;
          image_path: string | null;
          status: "active" | "claimed" | "hidden";
          created_at: string;
        };
        Insert: {
          creator_id: string;
          title: string;
          district: string;
          clue: string;
          description: string;
          image_path?: string | null;
        };
        Update: {
          title?: string;
          district?: string;
          clue?: string;
          description?: string;
          image_path?: string | null;
        };
        Relationships: [];
      };
      hunt_claims: {
        Row: {
          id: string;
          hunt_id: string;
          finder_id: string;
          created_at: string;
        };
        Insert: {
          hunt_id: string;
          finder_id: string;
        };
        Update: never;
        Relationships: [];
      };
      hunt_reports: {
        Row: {
          id: string;
          hunt_id: string;
          reporter_id: string;
          reason:
            | "unsafe_location"
            | "private_information"
            | "inappropriate"
            | "other";
          details: string | null;
          created_at: string;
        };
        Insert: {
          hunt_id: string;
          reporter_id: string;
          reason:
            | "unsafe_location"
            | "private_information"
            | "inappropriate"
            | "other";
          details?: string | null;
        };
        Update: never;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
