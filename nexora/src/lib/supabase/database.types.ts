
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "agent_log": {
                  Row: {
                    "agent_id": string,"created_at": string,"detalhes": Json | null,"id": number,"ref": string | null,"texto": string,"tipo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "agent_id": string,"created_at"?: string,"detalhes"?: Json | null,"id"?: never,"ref"?: string | null,"texto": string,"tipo"?: string
                  }
                  Update: {
                    "agent_id"?: string,"created_at"?: string,"detalhes"?: Json | null,"id"?: never,"ref"?: string | null,"texto"?: string,"tipo"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "agent_log_agent_id_fkey"
      columns: ["agent_id"]
isOneToOne: false
      referencedRelation: "agent_status"
      referencedColumns: ["id"]
    }
                  ]
                },"agent_status": {
                  Row: {
                    "atualizado_em": string,"estado": string,"id": string,"name": string,"tarefa": string | null,"ultimo": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "atualizado_em"?: string,"estado"?: string,"id": string,"name": string,"tarefa"?: string | null,"ultimo"?: string | null
                  }
                  Update: {
                    "atualizado_em"?: string,"estado"?: string,"id"?: string,"name"?: string,"tarefa"?: string | null,"ultimo"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"ai_conversations": {
                  Row: {
                    "created_at": string,"id": string,"organization_id": string,"title": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"organization_id": string,"title"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"organization_id"?: string,"title"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_conversations_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"ai_messages": {
                  Row: {
                    "content": string,"conversation_id": string,"created_at": string,"id": string,"organization_id": string,"role": string,"tools_used": (string)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "content": string,"conversation_id": string,"created_at"?: string,"id"?: string,"organization_id": string,"role": string,"tools_used"?: (string)[]
                  }
                  Update: {
                    "content"?: string,"conversation_id"?: string,"created_at"?: string,"id"?: string,"organization_id"?: string,"role"?: string,"tools_used"?: (string)[]
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_messages_organization_id_conversation_id_fkey"
      columns: ["organization_id","conversation_id"]
isOneToOne: false
      referencedRelation: "ai_conversations"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "ai_messages_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"ai_usage": {
                  Row: {
                    "conversation_id": string | null,"created_at": string,"id": number,"input_tokens": number,"model": string,"organization_id": string,"output_tokens": number,"tool_calls": number,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "conversation_id"?: string | null,"created_at"?: string,"id"?: never,"input_tokens"?: number,"model": string,"organization_id": string,"output_tokens"?: number,"tool_calls"?: number,"user_id"?: string | null
                  }
                  Update: {
                    "conversation_id"?: string | null,"created_at"?: string,"id"?: never,"input_tokens"?: number,"model"?: string,"organization_id"?: string,"output_tokens"?: number,"tool_calls"?: number,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_usage_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"appointments": {
                  Row: {
                    "created_at": string,"customer_id": string,"employee_id": string | null,"ends_at": string,"id": string,"notes": string | null,"organization_id": string,"service_id": string | null,"starts_at": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"customer_id": string,"employee_id"?: string | null,"ends_at": string,"id"?: string,"notes"?: string | null,"organization_id": string,"service_id"?: string | null,"starts_at": string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"customer_id"?: string,"employee_id"?: string | null,"ends_at"?: string,"id"?: string,"notes"?: string | null,"organization_id"?: string,"service_id"?: string | null,"starts_at"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "appointments_organization_id_customer_id_fkey"
      columns: ["organization_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "appointments_organization_id_employee_id_fkey"
      columns: ["organization_id","employee_id"]
isOneToOne: false
      referencedRelation: "employees"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "appointments_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "appointments_organization_id_service_id_fkey"
      columns: ["organization_id","service_id"]
isOneToOne: false
      referencedRelation: "services"
      referencedColumns: ["organization_id","id"]
    }
                  ]
                },"asaas_webhook_events": {
                  Row: {
                    "attempts": number,"error": string | null,"event_id": string,"event_type": string,"id": string,"payload": NonNullable<Json>,"payment_id": string | null,"processed_at": string | null,"received_at": string,"status": string,"subscription_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"error"?: string | null,"event_id": string,"event_type": string,"id"?: string,"payload": NonNullable<Json>,"payment_id"?: string | null,"processed_at"?: string | null,"received_at"?: string,"status"?: string,"subscription_id"?: string | null
                  }
                  Update: {
                    "attempts"?: number,"error"?: string | null,"event_id"?: string,"event_type"?: string,"id"?: string,"payload"?: NonNullable<Json>,"payment_id"?: string | null,"processed_at"?: string | null,"received_at"?: string,"status"?: string,"subscription_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"audit_logs": {
                  Row: {
                    "action": string,"actor_id": string | null,"changes": Json | null,"created_at": string,"entity": string,"entity_id": string | null,"id": number,"ip": unknown,"organization_id": string | null,"summary": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"changes"?: Json | null,"created_at"?: string,"entity": string,"entity_id"?: string | null,"id"?: never,"ip"?: unknown,"organization_id"?: string | null,"summary"?: string | null
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"changes"?: Json | null,"created_at"?: string,"entity"?: string,"entity_id"?: string | null,"id"?: never,"ip"?: unknown,"organization_id"?: string | null,"summary"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "audit_logs_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"bill_of_materials": {
                  Row: {
                    "component_id": string,"created_at": string,"id": string,"organization_id": string,"product_id": string,"quantity": number
                  }
                  ComputedFields: never
                  Insert: {
                    "component_id": string,"created_at"?: string,"id"?: string,"organization_id": string,"product_id": string,"quantity": number
                  }
                  Update: {
                    "component_id"?: string,"created_at"?: string,"id"?: string,"organization_id"?: string,"product_id"?: string,"quantity"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "bill_of_materials_organization_id_component_id_fkey"
      columns: ["organization_id","component_id"]
isOneToOne: false
      referencedRelation: "product_stock"
      referencedColumns: ["organization_id","product_id"]
    },{
      foreignKeyName: "bill_of_materials_organization_id_component_id_fkey"
      columns: ["organization_id","component_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "bill_of_materials_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bill_of_materials_organization_id_product_id_fkey"
      columns: ["organization_id","product_id"]
isOneToOne: false
      referencedRelation: "product_stock"
      referencedColumns: ["organization_id","product_id"]
    },{
      foreignKeyName: "bill_of_materials_organization_id_product_id_fkey"
      columns: ["organization_id","product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["organization_id","id"]
    }
                  ]
                },"campaigns": {
                  Row: {
                    "budget": number,"channel": string,"created_at": string,"ends_on": string | null,"goal": string | null,"id": string,"name": string,"organization_id": string,"starts_on": string | null,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "budget"?: number,"channel"?: string,"created_at"?: string,"ends_on"?: string | null,"goal"?: string | null,"id"?: string,"name": string,"organization_id": string,"starts_on"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "budget"?: number,"channel"?: string,"created_at"?: string,"ends_on"?: string | null,"goal"?: string | null,"id"?: string,"name"?: string,"organization_id"?: string,"starts_on"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "campaigns_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"contact_requests": {
                  Row: {
                    "company": string | null,"created_at": string,"email": string,"id": string,"message": string,"name": string,"phone": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company"?: string | null,"created_at"?: string,"email": string,"id"?: string,"message": string,"name": string,"phone"?: string | null,"status"?: string
                  }
                  Update: {
                    "company"?: string | null,"created_at"?: string,"email"?: string,"id"?: string,"message"?: string,"name"?: string,"phone"?: string | null,"status"?: string
                  }
                  Relationships: [
                    
                  ]
                },"contacts": {
                  Row: {
                    "created_at": string,"customer_id": string | null,"email": string | null,"id": string,"is_primary": boolean,"job_title": string | null,"name": string,"organization_id": string,"phone": string | null,"supplier_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"customer_id"?: string | null,"email"?: string | null,"id"?: string,"is_primary"?: boolean,"job_title"?: string | null,"name": string,"organization_id": string,"phone"?: string | null,"supplier_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"customer_id"?: string | null,"email"?: string | null,"id"?: string,"is_primary"?: boolean,"job_title"?: string | null,"name"?: string,"organization_id"?: string,"phone"?: string | null,"supplier_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "contacts_organization_id_customer_id_fkey"
      columns: ["organization_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "contacts_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "contacts_organization_id_supplier_id_fkey"
      columns: ["organization_id","supplier_id"]
isOneToOne: false
      referencedRelation: "suppliers"
      referencedColumns: ["organization_id","id"]
    }
                  ]
                },"contracts": {
                  Row: {
                    "billing_day": number | null,"created_at": string,"customer_id": string,"ends_on": string | null,"id": string,"monthly_value": number,"notes": string | null,"organization_id": string,"starts_on": string,"status": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "billing_day"?: number | null,"created_at"?: string,"customer_id": string,"ends_on"?: string | null,"id"?: string,"monthly_value"?: number,"notes"?: string | null,"organization_id": string,"starts_on"?: string,"status"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "billing_day"?: number | null,"created_at"?: string,"customer_id"?: string,"ends_on"?: string | null,"id"?: string,"monthly_value"?: number,"notes"?: string | null,"organization_id"?: string,"starts_on"?: string,"status"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "contracts_organization_id_customer_id_fkey"
      columns: ["organization_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "contracts_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"cost_centers": {
                  Row: {
                    "code": string | null,"created_at": string,"id": string,"name": string,"organization_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code"?: string | null,"created_at"?: string,"id"?: string,"name": string,"organization_id": string
                  }
                  Update: {
                    "code"?: string | null,"created_at"?: string,"id"?: string,"name"?: string,"organization_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "cost_centers_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"coupons": {
                  Row: {
                    "amount_off": number | null,"code": string,"created_at": string,"description": string | null,"duration_cycles": number | null,"id": string,"is_active": boolean,"max_redemptions": number | null,"percent_off": number | null,"redemptions": number,"valid_until": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_off"?: number | null,"code": string,"created_at"?: string,"description"?: string | null,"duration_cycles"?: number | null,"id"?: string,"is_active"?: boolean,"max_redemptions"?: number | null,"percent_off"?: number | null,"redemptions"?: number,"valid_until"?: string | null
                  }
                  Update: {
                    "amount_off"?: number | null,"code"?: string,"created_at"?: string,"description"?: string | null,"duration_cycles"?: number | null,"id"?: string,"is_active"?: boolean,"max_redemptions"?: number | null,"percent_off"?: number | null,"redemptions"?: number,"valid_until"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"customers": {
                  Row: {
                    "campaign_id": string | null,"city": string | null,"created_at": string,"created_by": string | null,"document": string | null,"email": string | null,"id": string,"kind": string,"name": string,"notes": string | null,"organization_id": string,"phone": string | null,"source": string | null,"state": string | null,"status": string,"trade_name": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "campaign_id"?: string | null,"city"?: string | null,"created_at"?: string,"created_by"?: string | null,"document"?: string | null,"email"?: string | null,"id"?: string,"kind"?: string,"name": string,"notes"?: string | null,"organization_id": string,"phone"?: string | null,"source"?: string | null,"state"?: string | null,"status"?: string,"trade_name"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "campaign_id"?: string | null,"city"?: string | null,"created_at"?: string,"created_by"?: string | null,"document"?: string | null,"email"?: string | null,"id"?: string,"kind"?: string,"name"?: string,"notes"?: string | null,"organization_id"?: string,"phone"?: string | null,"source"?: string | null,"state"?: string | null,"status"?: string,"trade_name"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customers_organization_id_campaign_id_fkey"
      columns: ["organization_id","campaign_id"]
isOneToOne: false
      referencedRelation: "campaigns"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "customers_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"departments": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"organization_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"organization_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"organization_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "departments_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"document_sequences": {
                  Row: {
                    "kind": string,"last_value": number,"organization_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "kind": string,"last_value"?: number,"organization_id": string
                  }
                  Update: {
                    "kind"?: string,"last_value"?: number,"organization_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "document_sequences_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"employees": {
                  Row: {
                    "created_at": string,"department_id": string | null,"email": string | null,"hired_on": string | null,"id": string,"is_technician": boolean,"job_title": string | null,"name": string,"organization_id": string,"phone": string | null,"status": string,"updated_at": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"department_id"?: string | null,"email"?: string | null,"hired_on"?: string | null,"id"?: string,"is_technician"?: boolean,"job_title"?: string | null,"name": string,"organization_id": string,"phone"?: string | null,"status"?: string,"updated_at"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"department_id"?: string | null,"email"?: string | null,"hired_on"?: string | null,"id"?: string,"is_technician"?: boolean,"job_title"?: string | null,"name"?: string,"organization_id"?: string,"phone"?: string | null,"status"?: string,"updated_at"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "employees_organization_id_department_id_fkey"
      columns: ["organization_id","department_id"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "employees_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"financial_accounts": {
                  Row: {
                    "bank_name": string | null,"created_at": string,"id": string,"is_active": boolean,"kind": string,"name": string,"opening_balance": number,"organization_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bank_name"?: string | null,"created_at"?: string,"id"?: string,"is_active"?: boolean,"kind"?: string,"name": string,"opening_balance"?: number,"organization_id": string,"updated_at"?: string
                  }
                  Update: {
                    "bank_name"?: string | null,"created_at"?: string,"id"?: string,"is_active"?: boolean,"kind"?: string,"name"?: string,"opening_balance"?: number,"organization_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "financial_accounts_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"financial_categories": {
                  Row: {
                    "created_at": string,"dre_group": string,"id": string,"name": string,"organization_id": string,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"dre_group": string,"id"?: string,"name": string,"organization_id": string,"type": string
                  }
                  Update: {
                    "created_at"?: string,"dre_group"?: string,"id"?: string,"name"?: string,"organization_id"?: string,"type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "financial_categories_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"financial_entries": {
                  Row: {
                    "account_id": string | null,"amount": number,"category_id": string | null,"cost_center_id": string | null,"created_at": string,"created_by": string | null,"customer_id": string | null,"description": string,"document_ref": string | null,"due_on": string,"id": string,"notes": string | null,"order_id": string | null,"organization_id": string,"paid_on": string | null,"purchase_order_id": string | null,"status": string,"supplier_id": string | null,"type": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "account_id"?: string | null,"amount": number,"category_id"?: string | null,"cost_center_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string | null,"description": string,"document_ref"?: string | null,"due_on": string,"id"?: string,"notes"?: string | null,"order_id"?: string | null,"organization_id": string,"paid_on"?: string | null,"purchase_order_id"?: string | null,"status"?: string,"supplier_id"?: string | null,"type": string,"updated_at"?: string
                  }
                  Update: {
                    "account_id"?: string | null,"amount"?: number,"category_id"?: string | null,"cost_center_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string | null,"description"?: string,"document_ref"?: string | null,"due_on"?: string,"id"?: string,"notes"?: string | null,"order_id"?: string | null,"organization_id"?: string,"paid_on"?: string | null,"purchase_order_id"?: string | null,"status"?: string,"supplier_id"?: string | null,"type"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "financial_entries_organization_id_account_id_fkey"
      columns: ["organization_id","account_id"]
isOneToOne: false
      referencedRelation: "financial_accounts"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "financial_entries_organization_id_category_id_fkey"
      columns: ["organization_id","category_id"]
isOneToOne: false
      referencedRelation: "financial_categories"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "financial_entries_organization_id_cost_center_id_fkey"
      columns: ["organization_id","cost_center_id"]
isOneToOne: false
      referencedRelation: "cost_centers"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "financial_entries_organization_id_customer_id_fkey"
      columns: ["organization_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "financial_entries_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "financial_entries_organization_id_order_id_fkey"
      columns: ["organization_id","order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "financial_entries_organization_id_supplier_id_fkey"
      columns: ["organization_id","supplier_id"]
isOneToOne: false
      referencedRelation: "suppliers"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "financial_entries_po_fk"
      columns: ["organization_id","purchase_order_id"]
isOneToOne: false
      referencedRelation: "purchase_orders"
      referencedColumns: ["organization_id","id"]
    }
                  ]
                },"goals": {
                  Row: {
                    "created_at": string,"current_value": number,"id": string,"metric": string,"organization_id": string,"owner_id": string | null,"period_end": string,"period_start": string,"target": number,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"current_value"?: number,"id"?: string,"metric"?: string,"organization_id": string,"owner_id"?: string | null,"period_end": string,"period_start": string,"target": number,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"current_value"?: number,"id"?: string,"metric"?: string,"organization_id"?: string,"owner_id"?: string | null,"period_end"?: string,"period_start"?: string,"target"?: number,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "goals_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "goals_organization_id_owner_id_fkey"
      columns: ["organization_id","owner_id"]
isOneToOne: false
      referencedRelation: "employees"
      referencedColumns: ["organization_id","id"]
    }
                  ]
                },"interactions": {
                  Row: {
                    "body": string | null,"created_at": string,"customer_id": string,"id": string,"kind": string,"occurred_at": string,"organization_id": string,"subject": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string | null,"created_at"?: string,"customer_id": string,"id"?: string,"kind"?: string,"occurred_at"?: string,"organization_id": string,"subject": string,"user_id"?: string | null
                  }
                  Update: {
                    "body"?: string | null,"created_at"?: string,"customer_id"?: string,"id"?: string,"kind"?: string,"occurred_at"?: string,"organization_id"?: string,"subject"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "interactions_organization_id_customer_id_fkey"
      columns: ["organization_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "interactions_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"inventory_count_items": {
                  Row: {
                    "counted_quantity": number,"id": string,"inventory_count_id": string,"organization_id": string,"product_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "counted_quantity": number,"id"?: string,"inventory_count_id": string,"organization_id": string,"product_id": string
                  }
                  Update: {
                    "counted_quantity"?: number,"id"?: string,"inventory_count_id"?: string,"organization_id"?: string,"product_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "inventory_count_items_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inventory_count_items_organization_id_inventory_count_id_fkey"
      columns: ["organization_id","inventory_count_id"]
isOneToOne: false
      referencedRelation: "inventory_counts"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "inventory_count_items_organization_id_product_id_fkey"
      columns: ["organization_id","product_id"]
isOneToOne: false
      referencedRelation: "product_stock"
      referencedColumns: ["organization_id","product_id"]
    },{
      foreignKeyName: "inventory_count_items_organization_id_product_id_fkey"
      columns: ["organization_id","product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["organization_id","id"]
    }
                  ]
                },"inventory_counts": {
                  Row: {
                    "applied_at": string | null,"created_at": string,"created_by": string | null,"id": string,"notes": string | null,"organization_id": string,"status": string,"warehouse_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "applied_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"notes"?: string | null,"organization_id": string,"status"?: string,"warehouse_id": string
                  }
                  Update: {
                    "applied_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"notes"?: string | null,"organization_id"?: string,"status"?: string,"warehouse_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "inventory_counts_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inventory_counts_organization_id_warehouse_id_fkey"
      columns: ["organization_id","warehouse_id"]
isOneToOne: false
      referencedRelation: "warehouses"
      referencedColumns: ["organization_id","id"]
    }
                  ]
                },"invitations": {
                  Row: {
                    "accepted_at": string | null,"created_at": string,"email": string,"expires_at": string,"id": string,"invited_by": string | null,"organization_id": string,"revoked_at": string | null,"role": Database["public"]['Enums']["org_role"],"token": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"created_at"?: string,"email": string,"expires_at"?: string,"id"?: string,"invited_by"?: string | null,"organization_id": string,"revoked_at"?: string | null,"role"?: Database["public"]['Enums']["org_role"],"token"?: string
                  }
                  Update: {
                    "accepted_at"?: string | null,"created_at"?: string,"email"?: string,"expires_at"?: string,"id"?: string,"invited_by"?: string | null,"organization_id"?: string,"revoked_at"?: string | null,"role"?: Database["public"]['Enums']["org_role"],"token"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invitations_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"invoices": {
                  Row: {
                    "amount": number,"id": string,"issued_at": string,"number": number,"organization_id": string,"paid_at": string | null,"payment_transaction_id": string | null,"period_end": string | null,"period_start": string | null,"status": string,"url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"id"?: string,"issued_at"?: string,"number"?: never,"organization_id": string,"paid_at"?: string | null,"payment_transaction_id"?: string | null,"period_end"?: string | null,"period_start"?: string | null,"status": string,"url"?: string | null
                  }
                  Update: {
                    "amount"?: number,"id"?: string,"issued_at"?: string,"number"?: never,"organization_id"?: string,"paid_at"?: string | null,"payment_transaction_id"?: string | null,"period_end"?: string | null,"period_start"?: string | null,"status"?: string,"url"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "invoices_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invoices_payment_transaction_id_fkey"
      columns: ["payment_transaction_id"]
isOneToOne: true
      referencedRelation: "payment_transactions"
      referencedColumns: ["id"]
    }
                  ]
                },"legal_acceptances": {
                  Row: {
                    "accepted_at": string,"document": string,"id": string,"ip": unknown,"organization_id": string | null,"user_agent": string | null,"user_id": string,"version": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string,"document": string,"id"?: string,"ip"?: unknown,"organization_id"?: string | null,"user_agent"?: string | null,"user_id": string,"version": string
                  }
                  Update: {
                    "accepted_at"?: string,"document"?: string,"id"?: string,"ip"?: unknown,"organization_id"?: string | null,"user_agent"?: string | null,"user_id"?: string,"version"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "legal_acceptances_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"modules": {
                  Row: {
                    "category": string,"created_at": string,"description": string,"icon": string,"id": string,"is_active": boolean,"is_core": boolean,"key": string,"min_plan_rank": number,"name": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "category": string,"created_at"?: string,"description"?: string,"icon"?: string,"id"?: string,"is_active"?: boolean,"is_core"?: boolean,"key": string,"min_plan_rank"?: number,"name": string,"sort_order"?: number
                  }
                  Update: {
                    "category"?: string,"created_at"?: string,"description"?: string,"icon"?: string,"id"?: string,"is_active"?: boolean,"is_core"?: boolean,"key"?: string,"min_plan_rank"?: number,"name"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"notification_reads": {
                  Row: {
                    "notification_id": string,"read_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "notification_id": string,"read_at"?: string,"user_id": string
                  }
                  Update: {
                    "notification_id"?: string,"read_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notification_reads_notification_id_fkey"
      columns: ["notification_id"]
isOneToOne: false
      referencedRelation: "notifications"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "body": string,"created_at": string,"href": string | null,"id": string,"kind": string,"organization_id": string,"read_at": string | null,"title": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string,"created_at"?: string,"href"?: string | null,"id"?: string,"kind"?: string,"organization_id": string,"read_at"?: string | null,"title": string,"user_id"?: string | null
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"href"?: string | null,"id"?: string,"kind"?: string,"organization_id"?: string,"read_at"?: string | null,"title"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"opportunities": {
                  Row: {
                    "closed_at": string | null,"created_at": string,"customer_id": string,"expected_close_on": string | null,"id": string,"lost_reason": string | null,"organization_id": string,"owner_id": string | null,"stage_id": string,"title": string,"updated_at": string,"value": number
                  }
                  ComputedFields: never
                  Insert: {
                    "closed_at"?: string | null,"created_at"?: string,"customer_id": string,"expected_close_on"?: string | null,"id"?: string,"lost_reason"?: string | null,"organization_id": string,"owner_id"?: string | null,"stage_id": string,"title": string,"updated_at"?: string,"value"?: number
                  }
                  Update: {
                    "closed_at"?: string | null,"created_at"?: string,"customer_id"?: string,"expected_close_on"?: string | null,"id"?: string,"lost_reason"?: string | null,"organization_id"?: string,"owner_id"?: string | null,"stage_id"?: string,"title"?: string,"updated_at"?: string,"value"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "opportunities_organization_id_customer_id_fkey"
      columns: ["organization_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "opportunities_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "opportunities_organization_id_stage_id_fkey"
      columns: ["organization_id","stage_id"]
isOneToOne: false
      referencedRelation: "pipeline_stages"
      referencedColumns: ["organization_id","id"]
    }
                  ]
                },"order_items": {
                  Row: {
                    "description": string,"id": string,"order_id": string,"organization_id": string,"product_id": string | null,"quantity": number,"service_id": string | null,"total": number | null,"unit_cost": number,"unit_price": number
                  }
                  ComputedFields: never
                  Insert: {
                    "description": string,"id"?: string,"order_id": string,"organization_id": string,"product_id"?: string | null,"quantity": number,"service_id"?: string | null,"total"?: never,"unit_cost"?: number,"unit_price": number
                  }
                  Update: {
                    "description"?: string,"id"?: string,"order_id"?: string,"organization_id"?: string,"product_id"?: string | null,"quantity"?: number,"service_id"?: string | null,"total"?: never,"unit_cost"?: number,"unit_price"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_items_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_organization_id_order_id_fkey"
      columns: ["organization_id","order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "order_items_organization_id_product_id_fkey"
      columns: ["organization_id","product_id"]
isOneToOne: false
      referencedRelation: "product_stock"
      referencedColumns: ["organization_id","product_id"]
    },{
      foreignKeyName: "order_items_organization_id_product_id_fkey"
      columns: ["organization_id","product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "order_items_organization_id_service_id_fkey"
      columns: ["organization_id","service_id"]
isOneToOne: false
      referencedRelation: "services"
      referencedColumns: ["organization_id","id"]
    }
                  ]
                },"orders": {
                  Row: {
                    "created_at": string,"created_by": string | null,"customer_id": string,"delivered_on": string | null,"discount": number,"due_on": string | null,"id": string,"issued_on": string,"notes": string | null,"number": number | null,"organization_id": string,"payment_method": string | null,"quote_id": string | null,"status": string,"subtotal": number,"total": number,"updated_at": string,"warehouse_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"customer_id": string,"delivered_on"?: string | null,"discount"?: number,"due_on"?: string | null,"id"?: string,"issued_on"?: string,"notes"?: string | null,"number"?: number | null,"organization_id": string,"payment_method"?: string | null,"quote_id"?: string | null,"status"?: string,"subtotal"?: number,"total"?: number,"updated_at"?: string,"warehouse_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"customer_id"?: string,"delivered_on"?: string | null,"discount"?: number,"due_on"?: string | null,"id"?: string,"issued_on"?: string,"notes"?: string | null,"number"?: number | null,"organization_id"?: string,"payment_method"?: string | null,"quote_id"?: string | null,"status"?: string,"subtotal"?: number,"total"?: number,"updated_at"?: string,"warehouse_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_organization_id_customer_id_fkey"
      columns: ["organization_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "orders_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_organization_id_quote_id_fkey"
      columns: ["organization_id","quote_id"]
isOneToOne: false
      referencedRelation: "quotes"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "orders_warehouse_fk"
      columns: ["organization_id","warehouse_id"]
isOneToOne: false
      referencedRelation: "warehouses"
      referencedColumns: ["organization_id","id"]
    }
                  ]
                },"organization_domains": {
                  Row: {
                    "created_at": string,"domain": string,"id": string,"organization_id": string,"verification_token": string,"verified_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"domain": string,"id"?: string,"organization_id": string,"verification_token"?: string,"verified_at"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"domain"?: string,"id"?: string,"organization_id"?: string,"verification_token"?: string,"verified_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "organization_domains_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"organization_members": {
                  Row: {
                    "created_at": string,"organization_id": string,"role": Database["public"]['Enums']["org_role"],"status": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"organization_id": string,"role"?: Database["public"]['Enums']["org_role"],"status"?: string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"organization_id"?: string,"role"?: Database["public"]['Enums']["org_role"],"status"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "organization_members_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"organization_modules": {
                  Row: {
                    "enabled": boolean,"enabled_at": string,"enabled_by": string | null,"module_id": string,"organization_id": string,"source": string
                  }
                  ComputedFields: never
                  Insert: {
                    "enabled"?: boolean,"enabled_at"?: string,"enabled_by"?: string | null,"module_id": string,"organization_id": string,"source"?: string
                  }
                  Update: {
                    "enabled"?: boolean,"enabled_at"?: string,"enabled_by"?: string | null,"module_id"?: string,"organization_id"?: string,"source"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "organization_modules_module_id_fkey"
      columns: ["module_id"]
isOneToOne: false
      referencedRelation: "modules"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "organization_modules_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"organization_settings": {
                  Row: {
                    "ai_enabled": boolean,"currency": string,"data_retention_days": number,"fiscal_year_start_month": number,"locale": string,"low_stock_alerts": boolean,"organization_id": string,"primary_color": string,"timezone": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_enabled"?: boolean,"currency"?: string,"data_retention_days"?: number,"fiscal_year_start_month"?: number,"locale"?: string,"low_stock_alerts"?: boolean,"organization_id": string,"primary_color"?: string,"timezone"?: string,"updated_at"?: string
                  }
                  Update: {
                    "ai_enabled"?: boolean,"currency"?: string,"data_retention_days"?: number,"fiscal_year_start_month"?: number,"locale"?: string,"low_stock_alerts"?: boolean,"organization_id"?: string,"primary_color"?: string,"timezone"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "organization_settings_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: true
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"organizations": {
                  Row: {
                    "created_at": string,"created_by": string | null,"document": string | null,"email": string | null,"id": string,"legal_name": string | null,"logo_url": string | null,"name": string,"niche": string | null,"onboarding_completed_at": string | null,"phone": string | null,"segment_id": string | null,"slug": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"document"?: string | null,"email"?: string | null,"id"?: string,"legal_name"?: string | null,"logo_url"?: string | null,"name": string,"niche"?: string | null,"onboarding_completed_at"?: string | null,"phone"?: string | null,"segment_id"?: string | null,"slug": string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"document"?: string | null,"email"?: string | null,"id"?: string,"legal_name"?: string | null,"logo_url"?: string | null,"name"?: string,"niche"?: string | null,"onboarding_completed_at"?: string | null,"phone"?: string | null,"segment_id"?: string | null,"slug"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "organizations_segment_id_fkey"
      columns: ["segment_id"]
isOneToOne: false
      referencedRelation: "segments"
      referencedColumns: ["id"]
    }
                  ]
                },"partner_commissions": {
                  Row: {
                    "amount": number,"base_value": number,"created_at": string,"id": string,"paid_at": string | null,"partner_user_id": string,"payment_transaction_id": string,"payout_id": string | null,"referral_id": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"base_value": number,"created_at"?: string,"id"?: string,"paid_at"?: string | null,"partner_user_id": string,"payment_transaction_id": string,"payout_id"?: string | null,"referral_id": string,"status"?: string
                  }
                  Update: {
                    "amount"?: number,"base_value"?: number,"created_at"?: string,"id"?: string,"paid_at"?: string | null,"partner_user_id"?: string,"payment_transaction_id"?: string,"payout_id"?: string | null,"referral_id"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "partner_commissions_partner_user_id_fkey"
      columns: ["partner_user_id"]
isOneToOne: false
      referencedRelation: "partners"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "partner_commissions_payment_transaction_id_fkey"
      columns: ["payment_transaction_id"]
isOneToOne: true
      referencedRelation: "payment_transactions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "partner_commissions_payout_id_fkey"
      columns: ["payout_id"]
isOneToOne: false
      referencedRelation: "partner_payouts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "partner_commissions_referral_id_fkey"
      columns: ["referral_id"]
isOneToOne: false
      referencedRelation: "referrals"
      referencedColumns: ["id"]
    }
                  ]
                },"partner_payouts": {
                  Row: {
                    "amount": number,"asaas_transfer_id": string | null,"created_at": string,"error": string | null,"finished_at": string | null,"id": string,"partner_user_id": string,"pix_key": string,"pix_key_type": string,"status": string,"validated_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"asaas_transfer_id"?: string | null,"created_at"?: string,"error"?: string | null,"finished_at"?: string | null,"id"?: string,"partner_user_id": string,"pix_key": string,"pix_key_type": string,"status"?: string,"validated_at"?: string | null
                  }
                  Update: {
                    "amount"?: number,"asaas_transfer_id"?: string | null,"created_at"?: string,"error"?: string | null,"finished_at"?: string | null,"id"?: string,"partner_user_id"?: string,"pix_key"?: string,"pix_key_type"?: string,"status"?: string,"validated_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "partner_payouts_partner_user_id_fkey"
      columns: ["partner_user_id"]
isOneToOne: false
      referencedRelation: "partners"
      referencedColumns: ["user_id"]
    }
                  ]
                },"partners": {
                  Row: {
                    "commission_rate": number,"created_at": string,"decided_at": string | null,"document": string,"name": string,"phone": string | null,"pix_changed_at": string,"pix_key": string,"pix_key_type": string | null,"status": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "commission_rate"?: number,"created_at"?: string,"decided_at"?: string | null,"document": string,"name": string,"phone"?: string | null,"pix_changed_at"?: string,"pix_key": string,"pix_key_type"?: string | null,"status"?: string,"user_id": string
                  }
                  Update: {
                    "commission_rate"?: number,"created_at"?: string,"decided_at"?: string | null,"document"?: string,"name"?: string,"phone"?: string | null,"pix_changed_at"?: string,"pix_key"?: string,"pix_key_type"?: string | null,"status"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"payment_transactions": {
                  Row: {
                    "asaas_payment_id": string,"billing_type": string | null,"created_at": string,"description": string | null,"due_date": string | null,"id": string,"invoice_url": string | null,"net_value": number | null,"organization_id": string,"paid_at": string | null,"raw_status": string,"status": string,"subscription_id": string | null,"updated_at": string,"value": number
                  }
                  ComputedFields: never
                  Insert: {
                    "asaas_payment_id": string,"billing_type"?: string | null,"created_at"?: string,"description"?: string | null,"due_date"?: string | null,"id"?: string,"invoice_url"?: string | null,"net_value"?: number | null,"organization_id": string,"paid_at"?: string | null,"raw_status": string,"status": string,"subscription_id"?: string | null,"updated_at"?: string,"value": number
                  }
                  Update: {
                    "asaas_payment_id"?: string,"billing_type"?: string | null,"created_at"?: string,"description"?: string | null,"due_date"?: string | null,"id"?: string,"invoice_url"?: string | null,"net_value"?: number | null,"organization_id"?: string,"paid_at"?: string | null,"raw_status"?: string,"status"?: string,"subscription_id"?: string | null,"updated_at"?: string,"value"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "payment_transactions_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payment_transactions_subscription_id_fkey"
      columns: ["subscription_id"]
isOneToOne: false
      referencedRelation: "subscriptions"
      referencedColumns: ["id"]
    }
                  ]
                },"permissions": {
                  Row: {
                    "description": string,"key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "description": string,"key": string
                  }
                  Update: {
                    "description"?: string,"key"?: string
                  }
                  Relationships: [
                    
                  ]
                },"pipeline_stages": {
                  Row: {
                    "created_at": string,"id": string,"kind": string,"name": string,"organization_id": string,"position": number,"probability": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"kind"?: string,"name": string,"organization_id": string,"position"?: number,"probability"?: number
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"kind"?: string,"name"?: string,"organization_id"?: string,"position"?: number,"probability"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "pipeline_stages_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"plan_features": {
                  Row: {
                    "id": string,"label": string,"plan_id": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"label": string,"plan_id": string,"sort_order"?: number
                  }
                  Update: {
                    "id"?: string,"label"?: string,"plan_id"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "plan_features_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "plans"
      referencedColumns: ["id"]
    }
                  ]
                },"plans": {
                  Row: {
                    "ai_messages_month": number,"code": string,"created_at": string,"description": string,"highlight": boolean,"id": string,"is_active": boolean,"is_public": boolean,"max_storage_mb": number,"max_users": number,"name": string,"price_monthly": number,"price_yearly": number,"rank": number,"trial_days": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_messages_month"?: number,"code": string,"created_at"?: string,"description"?: string,"highlight"?: boolean,"id"?: string,"is_active"?: boolean,"is_public"?: boolean,"max_storage_mb"?: number,"max_users": number,"name": string,"price_monthly": number,"price_yearly": number,"rank": number,"trial_days"?: number,"updated_at"?: string
                  }
                  Update: {
                    "ai_messages_month"?: number,"code"?: string,"created_at"?: string,"description"?: string,"highlight"?: boolean,"id"?: string,"is_active"?: boolean,"is_public"?: boolean,"max_storage_mb"?: number,"max_users"?: number,"name"?: string,"price_monthly"?: number,"price_yearly"?: number,"rank"?: number,"trial_days"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"product_categories": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"organization_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"organization_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"organization_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_categories_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"production_orders": {
                  Row: {
                    "created_at": string,"due_on": string | null,"finished_at": string | null,"id": string,"notes": string | null,"number": number | null,"organization_id": string,"product_id": string,"quantity": number,"started_at": string | null,"status": string,"total_cost": number,"updated_at": string,"warehouse_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"due_on"?: string | null,"finished_at"?: string | null,"id"?: string,"notes"?: string | null,"number"?: number | null,"organization_id": string,"product_id": string,"quantity": number,"started_at"?: string | null,"status"?: string,"total_cost"?: number,"updated_at"?: string,"warehouse_id": string
                  }
                  Update: {
                    "created_at"?: string,"due_on"?: string | null,"finished_at"?: string | null,"id"?: string,"notes"?: string | null,"number"?: number | null,"organization_id"?: string,"product_id"?: string,"quantity"?: number,"started_at"?: string | null,"status"?: string,"total_cost"?: number,"updated_at"?: string,"warehouse_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "production_orders_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "production_orders_organization_id_product_id_fkey"
      columns: ["organization_id","product_id"]
isOneToOne: false
      referencedRelation: "product_stock"
      referencedColumns: ["organization_id","product_id"]
    },{
      foreignKeyName: "production_orders_organization_id_product_id_fkey"
      columns: ["organization_id","product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "production_orders_organization_id_warehouse_id_fkey"
      columns: ["organization_id","warehouse_id"]
isOneToOne: false
      referencedRelation: "warehouses"
      referencedColumns: ["organization_id","id"]
    }
                  ]
                },"products": {
                  Row: {
                    "barcode": string | null,"category_id": string | null,"cost": number,"created_at": string,"description": string | null,"id": string,"is_active": boolean,"kind": string,"min_stock": number,"name": string,"organization_id": string,"price": number,"sku": string | null,"track_stock": boolean,"unit": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "barcode"?: string | null,"category_id"?: string | null,"cost"?: number,"created_at"?: string,"description"?: string | null,"id"?: string,"is_active"?: boolean,"kind"?: string,"min_stock"?: number,"name": string,"organization_id": string,"price"?: number,"sku"?: string | null,"track_stock"?: boolean,"unit"?: string,"updated_at"?: string
                  }
                  Update: {
                    "barcode"?: string | null,"category_id"?: string | null,"cost"?: number,"created_at"?: string,"description"?: string | null,"id"?: string,"is_active"?: boolean,"kind"?: string,"min_stock"?: number,"name"?: string,"organization_id"?: string,"price"?: number,"sku"?: string | null,"track_stock"?: boolean,"unit"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "products_organization_id_category_id_fkey"
      columns: ["organization_id","category_id"]
isOneToOne: false
      referencedRelation: "product_categories"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "products_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_url": string | null,"created_at": string,"email": string | null,"full_name": string,"id": string,"is_superadmin": boolean,"last_organization_id": string | null,"phone": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_url"?: string | null,"created_at"?: string,"email"?: string | null,"full_name"?: string,"id": string,"is_superadmin"?: boolean,"last_organization_id"?: string | null,"phone"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "avatar_url"?: string | null,"created_at"?: string,"email"?: string | null,"full_name"?: string,"id"?: string,"is_superadmin"?: boolean,"last_organization_id"?: string | null,"phone"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_last_org_fk"
      columns: ["last_organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"purchase_order_items": {
                  Row: {
                    "id": string,"organization_id": string,"product_id": string,"purchase_order_id": string,"quantity": number,"total": number | null,"unit_cost": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"organization_id": string,"product_id": string,"purchase_order_id": string,"quantity": number,"total"?: never,"unit_cost": number
                  }
                  Update: {
                    "id"?: string,"organization_id"?: string,"product_id"?: string,"purchase_order_id"?: string,"quantity"?: number,"total"?: never,"unit_cost"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "purchase_order_items_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "purchase_order_items_organization_id_product_id_fkey"
      columns: ["organization_id","product_id"]
isOneToOne: false
      referencedRelation: "product_stock"
      referencedColumns: ["organization_id","product_id"]
    },{
      foreignKeyName: "purchase_order_items_organization_id_product_id_fkey"
      columns: ["organization_id","product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "purchase_order_items_organization_id_purchase_order_id_fkey"
      columns: ["organization_id","purchase_order_id"]
isOneToOne: false
      referencedRelation: "purchase_orders"
      referencedColumns: ["organization_id","id"]
    }
                  ]
                },"purchase_orders": {
                  Row: {
                    "created_at": string,"expected_on": string | null,"id": string,"notes": string | null,"number": number | null,"organization_id": string,"received_on": string | null,"requested_by": string | null,"status": string,"supplier_id": string,"total": number,"updated_at": string,"warehouse_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"expected_on"?: string | null,"id"?: string,"notes"?: string | null,"number"?: number | null,"organization_id": string,"received_on"?: string | null,"requested_by"?: string | null,"status"?: string,"supplier_id": string,"total"?: number,"updated_at"?: string,"warehouse_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"expected_on"?: string | null,"id"?: string,"notes"?: string | null,"number"?: number | null,"organization_id"?: string,"received_on"?: string | null,"requested_by"?: string | null,"status"?: string,"supplier_id"?: string,"total"?: number,"updated_at"?: string,"warehouse_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "purchase_orders_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "purchase_orders_organization_id_supplier_id_fkey"
      columns: ["organization_id","supplier_id"]
isOneToOne: false
      referencedRelation: "suppliers"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "purchase_orders_organization_id_warehouse_id_fkey"
      columns: ["organization_id","warehouse_id"]
isOneToOne: false
      referencedRelation: "warehouses"
      referencedColumns: ["organization_id","id"]
    }
                  ]
                },"quote_items": {
                  Row: {
                    "description": string,"id": string,"organization_id": string,"product_id": string | null,"quantity": number,"quote_id": string,"service_id": string | null,"total": number | null,"unit_price": number
                  }
                  ComputedFields: never
                  Insert: {
                    "description": string,"id"?: string,"organization_id": string,"product_id"?: string | null,"quantity": number,"quote_id": string,"service_id"?: string | null,"total"?: never,"unit_price": number
                  }
                  Update: {
                    "description"?: string,"id"?: string,"organization_id"?: string,"product_id"?: string | null,"quantity"?: number,"quote_id"?: string,"service_id"?: string | null,"total"?: never,"unit_price"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "quote_items_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "quote_items_organization_id_product_id_fkey"
      columns: ["organization_id","product_id"]
isOneToOne: false
      referencedRelation: "product_stock"
      referencedColumns: ["organization_id","product_id"]
    },{
      foreignKeyName: "quote_items_organization_id_product_id_fkey"
      columns: ["organization_id","product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "quote_items_organization_id_quote_id_fkey"
      columns: ["organization_id","quote_id"]
isOneToOne: false
      referencedRelation: "quotes"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "quote_items_organization_id_service_id_fkey"
      columns: ["organization_id","service_id"]
isOneToOne: false
      referencedRelation: "services"
      referencedColumns: ["organization_id","id"]
    }
                  ]
                },"quotes": {
                  Row: {
                    "created_at": string,"created_by": string | null,"customer_id": string,"discount": number,"id": string,"notes": string | null,"number": number | null,"opportunity_id": string | null,"organization_id": string,"status": string,"subtotal": number,"total": number,"updated_at": string,"valid_until": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"customer_id": string,"discount"?: number,"id"?: string,"notes"?: string | null,"number"?: number | null,"opportunity_id"?: string | null,"organization_id": string,"status"?: string,"subtotal"?: number,"total"?: number,"updated_at"?: string,"valid_until"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"customer_id"?: string,"discount"?: number,"id"?: string,"notes"?: string | null,"number"?: number | null,"opportunity_id"?: string | null,"organization_id"?: string,"status"?: string,"subtotal"?: number,"total"?: number,"updated_at"?: string,"valid_until"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "quotes_organization_id_customer_id_fkey"
      columns: ["organization_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "quotes_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"rate_limits": {
                  Row: {
                    "hits": number,"key": string,"window_start": string
                  }
                  ComputedFields: never
                  Insert: {
                    "hits"?: number,"key": string,"window_start": string
                  }
                  Update: {
                    "hits"?: number,"key"?: string,"window_start"?: string
                  }
                  Relationships: [
                    
                  ]
                },"referral_codes": {
                  Row: {
                    "code": string,"created_at": string,"id": string,"kind": string,"organization_id": string | null,"owner_user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"id"?: string,"kind": string,"organization_id"?: string | null,"owner_user_id": string
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"id"?: string,"kind"?: string,"organization_id"?: string | null,"owner_user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "referral_codes_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"referrals": {
                  Row: {
                    "code_id": string,"converted_at": string | null,"created_at": string,"id": string,"referred_org_id": string,"reward_status": string,"rewarded_at": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code_id": string,"converted_at"?: string | null,"created_at"?: string,"id"?: string,"referred_org_id": string,"reward_status"?: string,"rewarded_at"?: string | null,"status"?: string
                  }
                  Update: {
                    "code_id"?: string,"converted_at"?: string | null,"created_at"?: string,"id"?: string,"referred_org_id"?: string,"reward_status"?: string,"rewarded_at"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "referrals_code_id_fkey"
      columns: ["code_id"]
isOneToOne: false
      referencedRelation: "referral_codes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "referrals_referred_org_id_fkey"
      columns: ["referred_org_id"]
isOneToOne: true
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"role_permissions": {
                  Row: {
                    "permission_key": string,"role": Database["public"]['Enums']["org_role"]
                  }
                  ComputedFields: never
                  Insert: {
                    "permission_key": string,"role": Database["public"]['Enums']["org_role"]
                  }
                  Update: {
                    "permission_key"?: string,"role"?: Database["public"]['Enums']["org_role"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "role_permissions_permission_key_fkey"
      columns: ["permission_key"]
isOneToOne: false
      referencedRelation: "permissions"
      referencedColumns: ["key"]
    }
                  ]
                },"segment_module_recommendations": {
                  Row: {
                    "level": Database["public"]['Enums']["recommendation_level"],"module_id": string,"reason": string,"segment_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "level": Database["public"]['Enums']["recommendation_level"],"module_id": string,"reason"?: string,"segment_id": string
                  }
                  Update: {
                    "level"?: Database["public"]['Enums']["recommendation_level"],"module_id"?: string,"reason"?: string,"segment_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "segment_module_recommendations_module_id_fkey"
      columns: ["module_id"]
isOneToOne: false
      referencedRelation: "modules"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "segment_module_recommendations_segment_id_fkey"
      columns: ["segment_id"]
isOneToOne: false
      referencedRelation: "segments"
      referencedColumns: ["id"]
    }
                  ]
                },"segments": {
                  Row: {
                    "code": string,"created_at": string,"description": string,"icon": string,"id": string,"is_active": boolean,"name": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"description"?: string,"icon"?: string,"id"?: string,"is_active"?: boolean,"name": string,"sort_order"?: number
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"description"?: string,"icon"?: string,"id"?: string,"is_active"?: boolean,"name"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"service_orders": {
                  Row: {
                    "completed_at": string | null,"created_at": string,"customer_id": string,"description": string | null,"id": string,"number": number | null,"organization_id": string,"scheduled_at": string | null,"service_id": string | null,"status": string,"technician_id": string | null,"title": string,"updated_at": string,"value": number
                  }
                  ComputedFields: never
                  Insert: {
                    "completed_at"?: string | null,"created_at"?: string,"customer_id": string,"description"?: string | null,"id"?: string,"number"?: number | null,"organization_id": string,"scheduled_at"?: string | null,"service_id"?: string | null,"status"?: string,"technician_id"?: string | null,"title": string,"updated_at"?: string,"value"?: number
                  }
                  Update: {
                    "completed_at"?: string | null,"created_at"?: string,"customer_id"?: string,"description"?: string | null,"id"?: string,"number"?: number | null,"organization_id"?: string,"scheduled_at"?: string | null,"service_id"?: string | null,"status"?: string,"technician_id"?: string | null,"title"?: string,"updated_at"?: string,"value"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "service_orders_organization_id_customer_id_fkey"
      columns: ["organization_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "service_orders_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "service_orders_organization_id_service_id_fkey"
      columns: ["organization_id","service_id"]
isOneToOne: false
      referencedRelation: "services"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "service_orders_organization_id_technician_id_fkey"
      columns: ["organization_id","technician_id"]
isOneToOne: false
      referencedRelation: "employees"
      referencedColumns: ["organization_id","id"]
    }
                  ]
                },"services": {
                  Row: {
                    "created_at": string,"description": string | null,"duration_minutes": number | null,"id": string,"is_active": boolean,"name": string,"organization_id": string,"price": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"duration_minutes"?: number | null,"id"?: string,"is_active"?: boolean,"name": string,"organization_id": string,"price"?: number,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"duration_minutes"?: number | null,"id"?: string,"is_active"?: boolean,"name"?: string,"organization_id"?: string,"price"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "services_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"stock_movements": {
                  Row: {
                    "created_at": string,"created_by": string | null,"id": string,"notes": string | null,"occurred_at": string,"order_id": string | null,"organization_id": string,"product_id": string,"production_order_id": string | null,"purchase_order_id": string | null,"quantity": number,"reason": string,"transfer_id": string | null,"type": string,"unit_cost": number,"warehouse_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"notes"?: string | null,"occurred_at"?: string,"order_id"?: string | null,"organization_id": string,"product_id": string,"production_order_id"?: string | null,"purchase_order_id"?: string | null,"quantity": number,"reason"?: string,"transfer_id"?: string | null,"type": string,"unit_cost"?: number,"warehouse_id": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"notes"?: string | null,"occurred_at"?: string,"order_id"?: string | null,"organization_id"?: string,"product_id"?: string,"production_order_id"?: string | null,"purchase_order_id"?: string | null,"quantity"?: number,"reason"?: string,"transfer_id"?: string | null,"type"?: string,"unit_cost"?: number,"warehouse_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "stock_movements_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stock_movements_organization_id_product_id_fkey"
      columns: ["organization_id","product_id"]
isOneToOne: false
      referencedRelation: "product_stock"
      referencedColumns: ["organization_id","product_id"]
    },{
      foreignKeyName: "stock_movements_organization_id_product_id_fkey"
      columns: ["organization_id","product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "stock_movements_organization_id_warehouse_id_fkey"
      columns: ["organization_id","warehouse_id"]
isOneToOne: false
      referencedRelation: "warehouses"
      referencedColumns: ["organization_id","id"]
    }
                  ]
                },"subscriptions": {
                  Row: {
                    "asaas_customer_id": string | null,"asaas_subscription_id": string | null,"billing_type": string | null,"cancel_at_period_end": boolean,"canceled_at": string | null,"coupon_id": string | null,"created_at": string,"current_period_end": string | null,"current_period_start": string | null,"cycle": Database["public"]['Enums']["billing_cycle"],"id": string,"organization_id": string,"plan_id": string,"price": number,"status": string,"trial_ends_at": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "asaas_customer_id"?: string | null,"asaas_subscription_id"?: string | null,"billing_type"?: string | null,"cancel_at_period_end"?: boolean,"canceled_at"?: string | null,"coupon_id"?: string | null,"created_at"?: string,"current_period_end"?: string | null,"current_period_start"?: string | null,"cycle"?: Database["public"]['Enums']["billing_cycle"],"id"?: string,"organization_id": string,"plan_id": string,"price": number,"status"?: string,"trial_ends_at"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "asaas_customer_id"?: string | null,"asaas_subscription_id"?: string | null,"billing_type"?: string | null,"cancel_at_period_end"?: boolean,"canceled_at"?: string | null,"coupon_id"?: string | null,"created_at"?: string,"current_period_end"?: string | null,"current_period_start"?: string | null,"cycle"?: Database["public"]['Enums']["billing_cycle"],"id"?: string,"organization_id"?: string,"plan_id"?: string,"price"?: number,"status"?: string,"trial_ends_at"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "subscriptions_coupon_id_fkey"
      columns: ["coupon_id"]
isOneToOne: false
      referencedRelation: "coupons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "subscriptions_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "subscriptions_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "plans"
      referencedColumns: ["id"]
    }
                  ]
                },"suppliers": {
                  Row: {
                    "city": string | null,"created_at": string,"document": string | null,"email": string | null,"id": string,"is_active": boolean,"name": string,"notes": string | null,"organization_id": string,"payment_terms": string | null,"phone": string | null,"state": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "city"?: string | null,"created_at"?: string,"document"?: string | null,"email"?: string | null,"id"?: string,"is_active"?: boolean,"name": string,"notes"?: string | null,"organization_id": string,"payment_terms"?: string | null,"phone"?: string | null,"state"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "city"?: string | null,"created_at"?: string,"document"?: string | null,"email"?: string | null,"id"?: string,"is_active"?: boolean,"name"?: string,"notes"?: string | null,"organization_id"?: string,"payment_terms"?: string | null,"phone"?: string | null,"state"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "suppliers_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"tasks": {
                  Row: {
                    "assignee_id": string | null,"completed_at": string | null,"created_at": string,"created_by": string | null,"customer_id": string | null,"description": string | null,"due_on": string | null,"id": string,"organization_id": string,"priority": string,"status": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assignee_id"?: string | null,"completed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string | null,"description"?: string | null,"due_on"?: string | null,"id"?: string,"organization_id": string,"priority"?: string,"status"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "assignee_id"?: string | null,"completed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string | null,"description"?: string | null,"due_on"?: string | null,"id"?: string,"organization_id"?: string,"priority"?: string,"status"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tasks_organization_id_assignee_id_fkey"
      columns: ["organization_id","assignee_id"]
isOneToOne: false
      referencedRelation: "employees"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "tasks_organization_id_customer_id_fkey"
      columns: ["organization_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "tasks_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"warehouses": {
                  Row: {
                    "address": string | null,"created_at": string,"id": string,"is_default": boolean,"name": string,"organization_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"created_at"?: string,"id"?: string,"is_default"?: boolean,"name": string,"organization_id": string
                  }
                  Update: {
                    "address"?: string | null,"created_at"?: string,"id"?: string,"is_default"?: boolean,"name"?: string,"organization_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "warehouses_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "product_stock": {
                  Row: {
                    "cost": number,"is_low": boolean | null,"min_stock": number,"name": string,"organization_id": string,"price": number,"product_id": string,"quantity": number | null,"sku": string | null,"unit": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "products_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"stock_levels": {
                  Row: {
                    "organization_id": string,"product_id": string,"quantity": number | null,"warehouse_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "stock_movements_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stock_movements_organization_id_product_id_fkey"
      columns: ["organization_id","product_id"]
isOneToOne: false
      referencedRelation: "product_stock"
      referencedColumns: ["organization_id","product_id"]
    },{
      foreignKeyName: "stock_movements_organization_id_product_id_fkey"
      columns: ["organization_id","product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["organization_id","id"]
    },{
      foreignKeyName: "stock_movements_organization_id_warehouse_id_fkey"
      columns: ["organization_id","warehouse_id"]
isOneToOne: false
      referencedRelation: "warehouses"
      referencedColumns: ["organization_id","id"]
    }
                  ]
                }
          }
          Functions: {
            "_new_referral_code":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"_require_permission":
{ Args: { "p_org": string,"p_perm": string }; Returns: undefined
                           },
"accept_invitation":
{ Args: { "p_token": string }; Returns: string
                           },
"agent_fim":
{ Args: { "p_agent": string,"p_detalhes"?: Json,"p_resumo": string }; Returns: number
                           },
"agent_inicio":
{ Args: { "p_agent": string,"p_commit"?: string,"p_tarefa": string }; Returns: number
                           },
"apply_inventory_count":
{ Args: { "p_count": string,"p_org": string }; Returns: number
                           },
"apply_partner":
{ Args: { "p_document": string,"p_name": string,"p_phone"?: string,"p_pix": string,"p_pix_type": string }; Returns: undefined
                           },
"attach_referral":
{ Args: { "p_code": string,"p_org": string }; Returns: boolean
                           },
"cancel_order":
{ Args: { "p_order": string,"p_org": string }; Returns: undefined
                           },
"check_rate_limit":
{ Args: { "p_key": string,"p_max": number,"p_window_seconds": number }; Returns: boolean
                           },
"claim_partner_payout":
{ Args: { "p_hold_days": number,"p_max": number,"p_partner": string }; Returns: {
              "amount": number,"over_limit": boolean,"payout_id": string
            }[]
                           },
"complete_onboarding":
{ Args: { "p_org": string }; Returns: undefined
                           },
"complete_production_order":
{ Args: { "p_id": string,"p_org": string }; Returns: number
                           },
"confirm_order":
{ Args: { "p_order": string,"p_org": string }; Returns: undefined
                           },
"convert_quote_to_order":
{ Args: { "p_org": string,"p_quote": string }; Returns: string
                           },
"create_organization":
{ Args: { "p_document"?: string,"p_module_keys"?: (string)[],"p_name": string,"p_plan_code"?: string,"p_segment_code": string,"p_slug": string,"p_start"?: string }; Returns: string
                           },
"dashboard_summary":
{ Args: { "p_org": string }; Returns: Json
                           },
"default_warehouse":
{ Args: { "p_org": string }; Returns: string
                           },
"delete_organization":
{ Args: { "p_confirm": string,"p_org": string }; Returns: undefined
                           },
"dre_report":
{ Args: { "p_from": string,"p_org": string,"p_to": string }; Returns: {
              "amount": number,"category": string,"dre_group": string,"type": string
            }[]
                           },
"expense_by_category":
{ Args: { "p_from": string,"p_org": string,"p_to": string }; Returns: {
              "amount": number,"category": string,"prev_amount": number
            }[]
                           },
"expire_subscriptions":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"finish_partner_payout":
{ Args: { "p_error"?: string,"p_payout": string,"p_status": string,"p_transfer_id"?: string }; Returns: undefined
                           },
"has_permission":
{ Args: { "org": string,"perm": string }; Returns: boolean
                           },
"is_org_member":
{ Args: { "org": string }; Returns: boolean
                           },
"is_superadmin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"mfa_ok":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"monthly_cashflow":
{ Args: { "p_months"?: number,"p_org": string }; Returns: {
              "expense": number,"income": number,"month": string,"sales": number
            }[]
                           },
"my_partner_code":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"my_referral_code":
{ Args: { "p_org": string }; Returns: string
                           },
"next_document_number":
{ Args: { "p_kind": string,"p_org": string }; Returns: number
                           },
"org_can_write":
{ Args: { "org": string }; Returns: boolean
                           },
"org_has_module":
{ Args: { "module_key": string,"org": string }; Returns: boolean
                           },
"org_plan_rank":
{ Args: { "p_org": string }; Returns: number
                           },
"org_role_of":
{ Args: { "org": string }; Returns: Database["public"]['Enums']["org_role"]
                           },
"receive_purchase_order":
{ Args: { "p_org": string,"p_po": string }; Returns: undefined
                           },
"redeem_coupon":
{ Args: { "p_code": string }; Returns: {
              "amount_off": number | null,
"code": string,
"created_at": string,
"description": string | null,
"duration_cycles": number | null,
"id": string,
"is_active": boolean,
"max_redemptions": number | null,
"percent_off": number | null,
"redemptions": number,
"valid_until": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "coupons"
        isOneToOne: true
        isSetofReturn: false
      } },
"reopen_partner_payout":
{ Args: { "p_payout": string,"p_reason": string }; Returns: undefined
                           },
"set_organization_modules":
{ Args: { "p_module_keys": (string)[],"p_org": string }; Returns: number
                           },
"settle_financial_entry":
{ Args: { "p_account"?: string,"p_entry": string,"p_org": string,"p_paid_on"?: string }; Returns: undefined
                           },
"top_customers":
{ Args: { "p_from": string,"p_limit"?: number,"p_org": string,"p_to": string }; Returns: {
              "customer_id": string,"name": string,"orders": number,"revenue": number
            }[]
                           },
"top_products":
{ Args: { "p_from": string,"p_limit"?: number,"p_org": string,"p_to": string }; Returns: {
              "margin": number,"name": string,"product_id": string,"quantity": number,"revenue": number
            }[]
                           },
"transfer_stock":
{ Args: { "p_from": string,"p_notes"?: string,"p_org": string,"p_product": string,"p_quantity": number,"p_to": string }; Returns: string
                           },
"validate_partner_transfer":
{ Args: { "p_pix_key": string,"p_transfer_id": string,"p_value": number }; Returns: boolean
                           }
          }
          Enums: {
            "billing_cycle": "monthly"|"yearly","module_tier": "essential"|"recommended"|"optional","org_role": "owner"|"admin"|"manager"|"member"|"viewer","recommendation_level": "essential"|"recommended"|"optional"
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
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "billing_cycle": ["monthly", "yearly"],"module_tier": ["essential", "recommended", "optional"],"org_role": ["owner", "admin", "manager", "member", "viewer"],"recommendation_level": ["essential", "recommended", "optional"]
          }
        }
} as const
