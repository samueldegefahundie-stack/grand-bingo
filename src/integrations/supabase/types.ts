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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      agents: {
        Row: {
          active: boolean
          created_at: string
          email: string | null
          house_cut_percent: number
          id: string
          name: string
          parent_agent_id: string | null
          token_balance: number
          user_id: string | null
        }
        Insert: {
          active?: boolean
          created_at?: string
          email?: string | null
          house_cut_percent?: number
          id?: string
          name: string
          parent_agent_id?: string | null
          token_balance?: number
          user_id?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          email?: string | null
          house_cut_percent?: number
          id?: string
          name?: string
          parent_agent_id?: string | null
          token_balance?: number
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agents_parent_agent_id_fkey"
            columns: ["parent_agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
        ]
      }
      games: {
        Row: {
          agent_id: string
          bet_amount: number
          called_numbers_count: number
          cards_count: number
          created_at: string
          house_cut_percent: number
          house_profit: number
          id: string
          player_winnings: number
          token_cost: number
          total_pot: number
          user_id: string | null
          winner_card_id: string | null
        }
        Insert: {
          agent_id: string
          bet_amount?: number
          called_numbers_count?: number
          cards_count?: number
          created_at?: string
          house_cut_percent?: number
          house_profit?: number
          id?: string
          player_winnings?: number
          token_cost?: number
          total_pot?: number
          user_id?: string | null
          winner_card_id?: string | null
        }
        Update: {
          agent_id?: string
          bet_amount?: number
          called_numbers_count?: number
          cards_count?: number
          created_at?: string
          house_cut_percent?: number
          house_profit?: number
          id?: string
          player_winnings?: number
          token_cost?: number
          total_pot?: number
          user_id?: string | null
          winner_card_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "games_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
        ]
      }
      host_sync_state: {
        Row: {
          called_numbers: Json
          cards: Json
          created_at: string
          current_number: number | null
          game_config: Json
          game_finished: boolean
          game_paused: boolean
          game_started: boolean
          id: string
          remaining_numbers: Json
          selected_card_ids: Json
          settings: Json
          updated_at: string
          user_id: string
          user_name: string
        }
        Insert: {
          called_numbers?: Json
          cards?: Json
          created_at?: string
          current_number?: number | null
          game_config?: Json
          game_finished?: boolean
          game_paused?: boolean
          game_started?: boolean
          id?: string
          remaining_numbers?: Json
          selected_card_ids?: Json
          settings?: Json
          updated_at?: string
          user_id: string
          user_name?: string
        }
        Update: {
          called_numbers?: Json
          cards?: Json
          created_at?: string
          current_number?: number | null
          game_config?: Json
          game_finished?: boolean
          game_paused?: boolean
          game_started?: boolean
          id?: string
          remaining_numbers?: Json
          selected_card_ids?: Json
          settings?: Json
          updated_at?: string
          user_id?: string
          user_name?: string
        }
        Relationships: []
      }
      token_transactions: {
        Row: {
          agent_id: string
          amount: number
          created_at: string
          created_by: string | null
          game_id: string | null
          id: string
          note: string | null
          transaction_type: string
          user_id: string | null
        }
        Insert: {
          agent_id: string
          amount: number
          created_at?: string
          created_by?: string | null
          game_id?: string | null
          id?: string
          note?: string | null
          transaction_type: string
          user_id?: string | null
        }
        Update: {
          agent_id?: string
          amount?: number
          created_at?: string
          created_by?: string | null
          game_id?: string | null
          id?: string
          note?: string | null
          transaction_type?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "token_transactions_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "token_transactions_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      adjust_agent_tokens: {
        Args: { _agent_id: string; _amount: number; _note?: string }
        Returns: {
          active: boolean
          created_at: string
          email: string | null
          house_cut_percent: number
          id: string
          name: string
          parent_agent_id: string | null
          token_balance: number
          user_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "agents"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      finish_game_with_token_deduction: {
        Args: {
          _agent_id: string
          _bet_amount: number
          _called_numbers_count: number
          _cards_count: number
          _house_cut_percent: number
          _house_profit: number
          _player_winnings: number
          _total_pot: number
          _winner_card_id?: string
        }
        Returns: {
          agent_id: string
          bet_amount: number
          called_numbers_count: number
          cards_count: number
          created_at: string
          house_cut_percent: number
          house_profit: number
          id: string
          player_winnings: number
          token_cost: number
          total_pot: number
          user_id: string | null
          winner_card_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "games"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: never; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "agent"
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
      app_role: ["admin", "agent"],
    },
  },
} as const
