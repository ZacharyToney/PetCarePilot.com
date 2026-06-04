export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      contact_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          meta: Json | null
          name: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          meta?: Json | null
          name: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          meta?: Json | null
          name?: string
          user_id?: string | null
        }
        Relationships: []
      }
      lead_attribution: {
        Row: {
          created_at: string
          email: string
          fbc: string | null
          fbclid: string | null
          fbp: string | null
          ga_client_id: string | null
          landing_url: string | null
          updated_at: string
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
        }
        Insert: {
          created_at?: string
          email: string
          fbc?: string | null
          fbclid?: string | null
          fbp?: string | null
          ga_client_id?: string | null
          landing_url?: string | null
          updated_at?: string
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          fbc?: string | null
          fbclid?: string | null
          fbp?: string | null
          ga_client_id?: string | null
          landing_url?: string | null
          updated_at?: string
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Relationships: []
      }
      health_events: {
        Row: {
          created_at: string
          id: string
          occurred_at: string
          payload: Json
          pet_id: string
          severity: Database["public"]["Enums"]["severity"] | null
          summary: string
          type: Database["public"]["Enums"]["event_type"]
        }
        Insert: {
          created_at?: string
          id?: string
          occurred_at?: string
          payload?: Json
          pet_id: string
          severity?: Database["public"]["Enums"]["severity"] | null
          summary: string
          type: Database["public"]["Enums"]["event_type"]
        }
        Update: {
          created_at?: string
          id?: string
          occurred_at?: string
          payload?: Json
          pet_id?: string
          severity?: Database["public"]["Enums"]["severity"] | null
          summary?: string
          type?: Database["public"]["Enums"]["event_type"]
        }
        Relationships: [
          {
            foreignKeyName: "health_events_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_meds: {
        Row: {
          active: boolean
          dose: string | null
          id: string
          name: string
          next_due_at: string | null
          pet_id: string
          schedule: string | null
        }
        Insert: {
          active?: boolean
          dose?: string | null
          id?: string
          name: string
          next_due_at?: string | null
          pet_id: string
          schedule?: string | null
        }
        Update: {
          active?: boolean
          dose?: string | null
          id?: string
          name?: string
          next_due_at?: string | null
          pet_id?: string
          schedule?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pet_meds_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_memory: {
        Row: {
          content: string
          created_at: string
          embedding: string | null
          id: string
          pet_id: string
          source_event_id: string | null
        }
        Insert: {
          content: string
          created_at?: string
          embedding?: string | null
          id?: string
          pet_id: string
          source_event_id?: string | null
        }
        Update: {
          content?: string
          created_at?: string
          embedding?: string | null
          id?: string
          pet_id?: string
          source_event_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pet_memory_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_memory_source_event_id_fkey"
            columns: ["source_event_id"]
            isOneToOne: false
            referencedRelation: "health_events"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_summaries: {
        Row: {
          pet_id: string
          summary: string
          updated_at: string
        }
        Insert: {
          pet_id: string
          summary?: string
          updated_at?: string
        }
        Update: {
          pet_id?: string
          summary?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_summaries_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: true
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
      pets: {
        Row: {
          birthdate: string | null
          breed: string | null
          created_at: string
          id: string
          known_conditions: string[]
          name: string
          neutered: boolean | null
          photo_url: string | null
          sex: string | null
          species: string
          user_id: string
          weight_kg: number | null
          weight_unit: string
        }
        Insert: {
          birthdate?: string | null
          breed?: string | null
          created_at?: string
          id?: string
          known_conditions?: string[]
          name: string
          neutered?: boolean | null
          photo_url?: string | null
          sex?: string | null
          species?: string
          user_id: string
          weight_kg?: number | null
          weight_unit?: string
        }
        Update: {
          birthdate?: string | null
          breed?: string | null
          created_at?: string
          id?: string
          known_conditions?: string[]
          name?: string
          neutered?: boolean | null
          photo_url?: string | null
          sex?: string | null
          species?: string
          user_id?: string
          weight_kg?: number | null
          weight_unit?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          id: string
          plan: Database["public"]["Enums"]["plan_tier"]
          stripe_customer_id: string | null
          subscription_status: Database["public"]["Enums"]["sub_status"]
          trial_ends_at: string | null
          trial_reminded: boolean
          welcomed: boolean
        }
        Insert: {
          created_at?: string
          email?: string | null
          id: string
          plan?: Database["public"]["Enums"]["plan_tier"]
          stripe_customer_id?: string | null
          subscription_status?: Database["public"]["Enums"]["sub_status"]
          trial_ends_at?: string | null
          trial_reminded?: boolean
          welcomed?: boolean
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          plan?: Database["public"]["Enums"]["plan_tier"]
          stripe_customer_id?: string | null
          subscription_status?: Database["public"]["Enums"]["sub_status"]
          trial_ends_at?: string | null
          trial_reminded?: boolean
          welcomed?: boolean
        }
        Relationships: []
      }
      triage_messages: {
        Row: {
          content: string
          created_at: string
          data: Json | null
          id: string
          image_paths: string[] | null
          image_url: string | null
          pet_id: string
          role: string
        }
        Insert: {
          content: string
          created_at?: string
          data?: Json | null
          id?: string
          image_paths?: string[] | null
          image_url?: string | null
          pet_id: string
          role: string
        }
        Update: {
          content?: string
          created_at?: string
          data?: Json | null
          id?: string
          image_paths?: string[] | null
          image_url?: string | null
          pet_id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "triage_messages_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
      usage_counters: {
        Row: {
          period_start: string
          triage_count: number
          user_id: string
        }
        Insert: {
          period_start?: string
          triage_count?: number
          user_id: string
        }
        Update: {
          period_start?: string
          triage_count?: number
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      match_pet_memories: {
        Args: {
          match_count?: number
          p_pet_id: string
          query_embedding: string
        }
        Returns: {
          content: string
          id: string
          similarity: number
        }[]
      }
    }
    Enums: {
      event_type: "triage" | "weight" | "note" | "vaccine" | "med" | "vet_visit"
      plan_tier: "free" | "pro" | "family"
      severity: "emergency" | "vet_soon" | "monitor" | "info"
      sub_status: "trialing" | "active" | "past_due" | "canceled" | "none"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      event_type: ["triage", "weight", "note", "vaccine", "med", "vet_visit"],
      plan_tier: ["free", "pro", "family"],
      severity: ["emergency", "vet_soon", "monitor", "info"],
      sub_status: ["trialing", "active", "past_due", "canceled", "none"],
    },
  },
} as const
