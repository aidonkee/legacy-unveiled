
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "agent_steps": {
                  Row: {
                    "cache_read_tokens": number,"cache_write_tokens": number,"cost_usd": number,"created_at": string,"duration_ms": number | null,"error": string | null,"id": string,"input": Json | null,"input_tokens": number,"migration_run_id": string,"model": string | null,"output": Json | null,"output_tokens": number,"project_id": string,"provider": string | null,"role": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cache_read_tokens"?: number,"cache_write_tokens"?: number,"cost_usd"?: number,"created_at"?: string,"duration_ms"?: number | null,"error"?: string | null,"id"?: string,"input"?: Json | null,"input_tokens"?: number,"migration_run_id": string,"model"?: string | null,"output"?: Json | null,"output_tokens"?: number,"project_id": string,"provider"?: string | null,"role": string,"status": string
                  }
                  Update: {
                    "cache_read_tokens"?: number,"cache_write_tokens"?: number,"cost_usd"?: number,"created_at"?: string,"duration_ms"?: number | null,"error"?: string | null,"id"?: string,"input"?: Json | null,"input_tokens"?: number,"migration_run_id"?: string,"model"?: string | null,"output"?: Json | null,"output_tokens"?: number,"project_id"?: string,"provider"?: string | null,"role"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "agent_steps_migration_run_id_fkey"
      columns: ["migration_run_id"]
isOneToOne: false
      referencedRelation: "migration_runs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "agent_steps_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"analysis_runs": {
                  Row: {
                    "created_at": string,"error": string | null,"finished_at": string | null,"id": string,"metrics": Json | null,"project_id": string,"started_at": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"error"?: string | null,"finished_at"?: string | null,"id"?: string,"metrics"?: Json | null,"project_id": string,"started_at"?: string | null,"status"?: string
                  }
                  Update: {
                    "created_at"?: string,"error"?: string | null,"finished_at"?: string | null,"id"?: string,"metrics"?: Json | null,"project_id"?: string,"started_at"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "analysis_runs_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"chat_messages": {
                  Row: {
                    "code_references": Json | null,"content": string,"created_at": string,"id": string,"owner_id": string,"project_id": string,"role": string,"thread_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code_references"?: Json | null,"content": string,"created_at"?: string,"id"?: string,"owner_id": string,"project_id": string,"role": string,"thread_id": string
                  }
                  Update: {
                    "code_references"?: Json | null,"content"?: string,"created_at"?: string,"id"?: string,"owner_id"?: string,"project_id"?: string,"role"?: string,"thread_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "chat_messages_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "chat_messages_thread_id_fkey"
      columns: ["thread_id"]
isOneToOne: false
      referencedRelation: "chat_threads"
      referencedColumns: ["id"]
    }
                  ]
                },"chat_threads": {
                  Row: {
                    "created_at": string,"end_line": number | null,"file_id": string | null,"id": string,"owner_id": string,"project_id": string,"start_line": number | null,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"end_line"?: number | null,"file_id"?: string | null,"id"?: string,"owner_id": string,"project_id": string,"start_line"?: number | null,"title": string
                  }
                  Update: {
                    "created_at"?: string,"end_line"?: number | null,"file_id"?: string | null,"id"?: string,"owner_id"?: string,"project_id"?: string,"start_line"?: number | null,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "chat_threads_file_id_fkey"
      columns: ["file_id"]
isOneToOne: false
      referencedRelation: "project_files"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "chat_threads_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"credit_accounts": {
                  Row: {
                    "created_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"credit_ledger": {
                  Row: {
                    "amount": number,"created_at": string,"description": string | null,"id": number,"idempotency_key": string | null,"kind": string,"reference_id": string | null,"reference_type": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"description"?: string | null,"id"?: never,"idempotency_key"?: string | null,"kind": string,"reference_id"?: string | null,"reference_type"?: string | null,"user_id": string
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"description"?: string | null,"id"?: never,"idempotency_key"?: string | null,"kind"?: string,"reference_id"?: string | null,"reference_type"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "credit_ledger_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "credit_accounts"
      referencedColumns: ["user_id"]
    }
                  ]
                },"generated_files": {
                  Row: {
                    "content": string,"created_at": string,"id": string,"migration_run_id": string,"module": string | null,"path": string,"project_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "content": string,"created_at"?: string,"id"?: string,"migration_run_id": string,"module"?: string | null,"path": string,"project_id": string
                  }
                  Update: {
                    "content"?: string,"created_at"?: string,"id"?: string,"migration_run_id"?: string,"module"?: string | null,"path"?: string,"project_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "generated_files_migration_run_id_fkey"
      columns: ["migration_run_id"]
isOneToOne: false
      referencedRelation: "migration_runs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "generated_files_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"graph_edges": {
                  Row: {
                    "analysis_run_id": string,"end_line": number,"file_id": string,"id": string,"kind": string,"project_id": string,"source_node_id": string,"start_line": number,"target_node_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "analysis_run_id": string,"end_line": number,"file_id": string,"id"?: string,"kind": string,"project_id": string,"source_node_id": string,"start_line": number,"target_node_id": string
                  }
                  Update: {
                    "analysis_run_id"?: string,"end_line"?: number,"file_id"?: string,"id"?: string,"kind"?: string,"project_id"?: string,"source_node_id"?: string,"start_line"?: number,"target_node_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "graph_edges_analysis_run_id_fkey"
      columns: ["analysis_run_id"]
isOneToOne: false
      referencedRelation: "analysis_runs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "graph_edges_file_id_fkey"
      columns: ["file_id"]
isOneToOne: false
      referencedRelation: "project_files"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "graph_edges_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "graph_edges_source_node_id_fkey"
      columns: ["source_node_id"]
isOneToOne: false
      referencedRelation: "graph_nodes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "graph_edges_target_node_id_fkey"
      columns: ["target_node_id"]
isOneToOne: false
      referencedRelation: "graph_nodes"
      referencedColumns: ["id"]
    }
                  ]
                },"graph_nodes": {
                  Row: {
                    "analysis_run_id": string,"data": Json | null,"end_line": number | null,"file_id": string | null,"id": string,"key": string,"kind": string,"label": string,"project_id": string,"start_line": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "analysis_run_id": string,"data"?: Json | null,"end_line"?: number | null,"file_id"?: string | null,"id"?: string,"key": string,"kind": string,"label": string,"project_id": string,"start_line"?: number | null
                  }
                  Update: {
                    "analysis_run_id"?: string,"data"?: Json | null,"end_line"?: number | null,"file_id"?: string | null,"id"?: string,"key"?: string,"kind"?: string,"label"?: string,"project_id"?: string,"start_line"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "graph_nodes_analysis_run_id_fkey"
      columns: ["analysis_run_id"]
isOneToOne: false
      referencedRelation: "analysis_runs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "graph_nodes_file_id_fkey"
      columns: ["file_id"]
isOneToOne: false
      referencedRelation: "project_files"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "graph_nodes_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"issues": {
                  Row: {
                    "analysis_run_id": string,"created_at": string,"end_line": number,"evidence": Json | null,"file_id": string,"id": string,"message": string,"project_id": string,"rule_id": string,"severity": string,"start_line": number
                  }
                  ComputedFields: never
                  Insert: {
                    "analysis_run_id": string,"created_at"?: string,"end_line": number,"evidence"?: Json | null,"file_id": string,"id"?: string,"message": string,"project_id": string,"rule_id": string,"severity": string,"start_line": number
                  }
                  Update: {
                    "analysis_run_id"?: string,"created_at"?: string,"end_line"?: number,"evidence"?: Json | null,"file_id"?: string,"id"?: string,"message"?: string,"project_id"?: string,"rule_id"?: string,"severity"?: string,"start_line"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "issues_analysis_run_id_fkey"
      columns: ["analysis_run_id"]
isOneToOne: false
      referencedRelation: "analysis_runs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "issues_file_id_fkey"
      columns: ["file_id"]
isOneToOne: false
      referencedRelation: "project_files"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "issues_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"jobs_events": {
                  Row: {
                    "created_at": string,"data": Json | null,"id": number,"job_id": string,"kind": string,"level": string,"message": string,"progress": number | null,"project_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"data"?: Json | null,"id"?: never,"job_id": string,"kind": string,"level"?: string,"message": string,"progress"?: number | null,"project_id": string
                  }
                  Update: {
                    "created_at"?: string,"data"?: Json | null,"id"?: never,"job_id"?: string,"kind"?: string,"level"?: string,"message"?: string,"progress"?: number | null,"project_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "jobs_events_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"migration_runs": {
                  Row: {
                    "analysis_run_id": string | null,"created_at": string,"error": string | null,"estimated_credits": number | null,"finished_at": string | null,"id": string,"project_id": string,"reserved_credits": number,"spent_credits": number,"started_at": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "analysis_run_id"?: string | null,"created_at"?: string,"error"?: string | null,"estimated_credits"?: number | null,"finished_at"?: string | null,"id"?: string,"project_id": string,"reserved_credits"?: number,"spent_credits"?: number,"started_at"?: string | null,"status"?: string
                  }
                  Update: {
                    "analysis_run_id"?: string | null,"created_at"?: string,"error"?: string | null,"estimated_credits"?: number | null,"finished_at"?: string | null,"id"?: string,"project_id"?: string,"reserved_credits"?: number,"spent_credits"?: number,"started_at"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "migration_runs_analysis_run_id_fkey"
      columns: ["analysis_run_id"]
isOneToOne: false
      referencedRelation: "analysis_runs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "migration_runs_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"payments": {
                  Row: {
                    "amount_minor": number,"created_at": string,"credits": number,"currency": string,"id": string,"provider": string,"provider_payment_id": string | null,"status": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_minor": number,"created_at"?: string,"credits": number,"currency": string,"id"?: string,"provider": string,"provider_payment_id"?: string | null,"status"?: string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "amount_minor"?: number,"created_at"?: string,"credits"?: number,"currency"?: string,"id"?: string,"provider"?: string,"provider_payment_id"?: string | null,"status"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "avatar_url": string | null,"created_at": string,"display_name": string | null,"github_login": string | null,"id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_url"?: string | null,"created_at"?: string,"display_name"?: string | null,"github_login"?: string | null,"id": string,"updated_at"?: string
                  }
                  Update: {
                    "avatar_url"?: string | null,"created_at"?: string,"display_name"?: string | null,"github_login"?: string | null,"id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"project_files": {
                  Row: {
                    "content": string,"created_at": string,"encoding": string,"id": string,"language": string,"line_count": number,"path": string,"project_id": string,"sha256": string,"size_bytes": number
                  }
                  ComputedFields: never
                  Insert: {
                    "content": string,"created_at"?: string,"encoding": string,"id"?: string,"language": string,"line_count": number,"path": string,"project_id": string,"sha256": string,"size_bytes": number
                  }
                  Update: {
                    "content"?: string,"created_at"?: string,"encoding"?: string,"id"?: string,"language"?: string,"line_count"?: number,"path"?: string,"project_id"?: string,"sha256"?: string,"size_bytes"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "project_files_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"project_sources": {
                  Row: {
                    "commit_sha": string | null,"created_at": string,"git_ref": string | null,"github_owner": string | null,"github_repo": string | null,"id": string,"kind": string,"project_id": string,"storage_path": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "commit_sha"?: string | null,"created_at"?: string,"git_ref"?: string | null,"github_owner"?: string | null,"github_repo"?: string | null,"id"?: string,"kind": string,"project_id": string,"storage_path"?: string | null
                  }
                  Update: {
                    "commit_sha"?: string | null,"created_at"?: string,"git_ref"?: string | null,"github_owner"?: string | null,"github_repo"?: string | null,"id"?: string,"kind"?: string,"project_id"?: string,"storage_path"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "project_sources_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"projects": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"owner_id": string,"status": string,"status_message": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"owner_id": string,"status"?: string,"status_message"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"owner_id"?: string,"status"?: string,"status_message"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"verification_results": {
                  Row: {
                    "check_name": string,"created_at": string,"duration_ms": number | null,"id": string,"migration_run_id": string,"output": string | null,"project_id": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "check_name": string,"created_at"?: string,"duration_ms"?: number | null,"id"?: string,"migration_run_id": string,"output"?: string | null,"project_id": string,"status": string
                  }
                  Update: {
                    "check_name"?: string,"created_at"?: string,"duration_ms"?: number | null,"id"?: string,"migration_run_id"?: string,"output"?: string | null,"project_id"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "verification_results_migration_run_id_fkey"
      columns: ["migration_run_id"]
isOneToOne: false
      referencedRelation: "migration_runs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "verification_results_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "owns_project":
{ Args: { "target_project_id": string }; Returns: boolean
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const
