import type { RegistrationStatus } from '../website-accounts'

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

type AgreementTable<Row, Insert = never, Update = never> = {
  Row: Row
  Insert: Insert
  Update: Update
  Relationships: []
}

type EmployerFields = {
  name: string
  kind: string
  contact: string | null
  active: boolean
}

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      employers: AgreementTable<EmployerFields & { id: string; workspace_id: string; agreement_revision: number }, EmployerFields, EmployerFields>
      condition_categories: AgreementTable<{ code: string; label: string }>
      condition_items: AgreementTable<{
        code: string; category_code: string; label: string; value_kind: string
        unit: string | null; currency: string | null
      }>
      employer_agreements: AgreementTable<{
        id: string; workspace_id: string; employer_id: string
        effective_from: string; source_note: string | null
      }>
      employer_conditions: AgreementTable<{
        workspace_id: string; agreement_id: string; item_code: string; value: Json
      }>
      property_agreements: AgreementTable<{
        workspace_id: string; property_id: string; agreement_id: string; accepted_on: string
      }>

      call_logs: {
        Row: {
          agent_id: string | null
          called_at: string
          id: string
          next_followup_at: string | null
          notes: string | null
          property_id: string
          property_status: Database["public"]["Enums"]["property_status"] | null
          result: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          agent_id?: string | null
          called_at?: string
          id?: string
          next_followup_at?: string | null
          notes?: string | null
          property_id: string
          property_status?:
            | Database["public"]["Enums"]["property_status"]
            | null
          result: string
          workspace_id?: string
        }
        Update: {
          agent_id?: string | null
          called_at?: string
          id?: string
          next_followup_at?: string | null
          notes?: string | null
          property_id?: string
          property_status?:
            | Database["public"]["Enums"]["property_status"]
            | null
          result?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "call_logs_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_logs_workspace_id_property_id_fkey"
            columns: ["workspace_id", "property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      coordination_logs: {
        Row: {
          channel: string
          content: string | null
          id: string
          occurred_at: string
          property_id: string
          subject: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          channel: string
          content?: string | null
          id?: string
          occurred_at?: string
          property_id: string
          subject: string
          workspace_id?: string
        }
        Update: {
          channel?: string
          content?: string | null
          id?: string
          occurred_at?: string
          property_id?: string
          subject?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coordination_logs_workspace_id_property_id_fkey"
            columns: ["workspace_id", "property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      leads: {
        Row: {
          id: string
          workspace_id: string
          property_id: string
          listing_id: string | null
          full_name: string
          phone: string
          source_channel: string
          status: string
          notes: string | null
          created_at: string
        }
        Insert: {
          id?: string
          workspace_id?: string
          property_id: string
          listing_id?: string | null
          full_name: string
          phone: string
          source_channel: string
          status?: string
          notes?: string | null
          created_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["leads"]["Row"]>
        Relationships: [
          {
            foreignKeyName: "leads_workspace_id_property_id_fkey"
            columns: ["workspace_id", "property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "leads_workspace_id_property_id_listing_id_fkey"
            columns: ["workspace_id", "property_id", "listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["workspace_id", "property_id", "id"]
          },
        ]
      }
      listing_posts: {
        Row: {
          channel: string
          id: string
          listing_id: string
          notes: string | null
          post_url: string | null
          posted_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          channel: string
          id?: string
          listing_id: string
          notes?: string | null
          post_url?: string | null
          posted_at?: string
          workspace_id?: string
        }
        Update: {
          channel?: string
          id?: string
          listing_id?: string
          notes?: string | null
          post_url?: string | null
          posted_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_posts_workspace_id_listing_id_fkey"
            columns: ["workspace_id", "listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      listings: {
        Row: {
          content: string
          created_at: string
          id: string
          property_id: string
          status: string
          title: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          property_id: string
          status?: string
          title: string
          workspace_id?: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          property_id?: string
          status?: string
          title?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "listings_workspace_id_property_id_fkey"
            columns: ["workspace_id", "property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      owners: {
        Row: {
          full_name: string
          id: string
          line_id: string | null
          notes: string | null
          phone: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          full_name: string
          id?: string
          line_id?: string | null
          notes?: string | null
          phone?: string | null
          workspace_id?: string
        }
        Update: {
          full_name?: string
          id?: string
          line_id?: string | null
          notes?: string | null
          phone?: string | null
          workspace_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          display_name: string
          id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          display_name?: string
          id: string
          workspace_id: string
        }
        Update: {
          display_name?: string
          id?: string
          workspace_id?: string
        }
        Relationships: []
      }
      properties: {
        Row: {
          address: string | null
          age_years: number | null
          appliances: string | null
          area_sqm: number | null
          bathrooms: number | null
          bedrooms: number | null
          condition: string | null
          created_at: string
          district: string | null
          document_status: string | null
          facilities: string | null
          form_details: Json
          furniture: string | null
          highlights: string | null
          id: string
          land_area_sqwa: number | null
          media_urls: string | null
          next_followup_at: string | null
          owner_id: string | null
          parking: number | null
          price_rent: number | null
          price_sale: number | null
          project_name: string | null
          property_type: string
          province: string | null
          status: Database["public"]["Enums"]["property_status"]
          terms: string | null
          title: string
          transport: string | null
          viewing_instructions: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          age_years?: number | null
          appliances?: string | null
          area_sqm?: number | null
          bathrooms?: number | null
          bedrooms?: number | null
          condition?: string | null
          created_at?: string
          district?: string | null
          document_status?: string | null
          facilities?: string | null
          form_details?: Json
          furniture?: string | null
          highlights?: string | null
          id?: string
          land_area_sqwa?: number | null
          media_urls?: string | null
          next_followup_at?: string | null
          owner_id?: string | null
          parking?: number | null
          price_rent?: number | null
          price_sale?: number | null
          project_name?: string | null
          property_type: string
          province?: string | null
          status?: Database["public"]["Enums"]["property_status"]
          terms?: string | null
          title: string
          transport?: string | null
          viewing_instructions?: string | null
          workspace_id?: string
        }
        Update: {
          address?: string | null
          age_years?: number | null
          appliances?: string | null
          area_sqm?: number | null
          bathrooms?: number | null
          bedrooms?: number | null
          condition?: string | null
          created_at?: string
          district?: string | null
          document_status?: string | null
          facilities?: string | null
          form_details?: Json
          furniture?: string | null
          highlights?: string | null
          id?: string
          land_area_sqwa?: number | null
          media_urls?: string | null
          next_followup_at?: string | null
          owner_id?: string | null
          parking?: number | null
          price_rent?: number | null
          price_sale?: number | null
          project_name?: string | null
          property_type?: string
          province?: string | null
          status?: Database["public"]["Enums"]["property_status"]
          terms?: string | null
          title?: string
          transport?: string | null
          viewing_instructions?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "properties_workspace_id_owner_id_fkey"
            columns: ["workspace_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "owners"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      tasks: {
        Row: {
          due_at: string | null
          id: string
          property_id: string
          status: string
          title: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          due_at?: string | null
          id?: string
          property_id: string
          status?: string
          title: string
          workspace_id?: string
        }
        Update: {
          due_at?: string | null
          id?: string
          property_id?: string
          status?: string
          title?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_workspace_id_property_id_fkey"
            columns: ["workspace_id", "property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      publish_employer_agreement: {
        Args: { target_employer: string; starts_on: string; terms: Json; reference_note?: string }
        Returns: string
      }
      assign_property_agreement: {
        Args: { target_property: string; target_employer: string; received_on: string }
        Returns: string
      }

      relpos_list_website_accounts: {
        Args: Record<PropertyKey, never>
        Returns: { site_id: string; registration_status: RegistrationStatus; username: string | null; has_password: boolean }[]
      }
      relpos_list_website_accounts_v2: {
        Args: Record<PropertyKey, never>
        Returns: { site_id: string; registration_status: RegistrationStatus; username: string | null; phone: string | null; has_password: boolean }[]
      }
      relpos_save_website_account: {
        Args: { target_site: string; new_status: RegistrationStatus; new_username: string; new_password: string | null; clear_password: boolean; new_phone?: string | null }
        Returns: undefined
      }
      relpos_reveal_website_password: { Args: { target_site: string }; Returns: string | null }
      relpos_save_website_post: {
        Args: {
          target_property: string
          target_listing: string
          website_channel: string
          website_post_url: string
          website_notes: string | null
        }
        Returns: undefined
      }
      relpos_property_channels: { Args: { target_property: string }; Returns: { channel: string }[] }
      relpos_lead_channels: { Args: Record<PropertyKey, never>; Returns: { channel: string; lead_count: number }[] }
      relms_workspace: { Args: Record<PropertyKey, never>; Returns: string }
    }
    Enums: {
      property_status:
        | "available"
        | "selling"
        | "renting"
        | "reserved"
        | "sold"
        | "rented"
        | "pending_post"
        | "posted"
        | "has_leads"
        | "closed"
        | "withdrawn"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      property_status: [
        "available",
        "selling",
        "renting",
        "reserved",
        "sold",
        "rented",
        "pending_post",
        "posted",
        "has_leads",
        "closed",
        "withdrawn",
      ],
    },
  },
} as const
