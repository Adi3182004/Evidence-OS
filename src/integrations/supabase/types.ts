export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5";
  };
  public: {
    Tables: {
      annotations: {
        Row: {
          author_id: string;
          body: string | null;
          case_id: string;
          color: string | null;
          created_at: string;
          evidence_id: string;
          id: string;
          kind: string;
          label: string | null;
          page: number | null;
          region: Json | null;
          timestamp_ms: number | null;
          updated_at: string;
        };
        Insert: {
          author_id: string;
          body?: string | null;
          case_id: string;
          color?: string | null;
          created_at?: string;
          evidence_id: string;
          id?: string;
          kind?: string;
          label?: string | null;
          page?: number | null;
          region?: Json | null;
          timestamp_ms?: number | null;
          updated_at?: string;
        };
        Update: {
          author_id?: string;
          body?: string | null;
          case_id?: string;
          color?: string | null;
          created_at?: string;
          evidence_id?: string;
          id?: string;
          kind?: string;
          label?: string | null;
          page?: number | null;
          region?: Json | null;
          timestamp_ms?: number | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "annotations_case_id_fkey";
            columns: ["case_id"];
            isOneToOne: false;
            referencedRelation: "cases";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "annotations_evidence_id_fkey";
            columns: ["evidence_id"];
            isOneToOne: false;
            referencedRelation: "evidence";
            referencedColumns: ["id"];
          },
        ];
      };
      audit_log: {
        Row: {
          actor_id: string | null;
          case_id: string | null;
          created_at: string;
          id: string;
          metadata: Json;
          target: string;
          verb: string;
        };
        Insert: {
          actor_id?: string | null;
          case_id?: string | null;
          created_at?: string;
          id?: string;
          metadata?: Json;
          target: string;
          verb: string;
        };
        Update: {
          actor_id?: string | null;
          case_id?: string | null;
          created_at?: string;
          id?: string;
          metadata?: Json;
          target?: string;
          verb?: string;
        };
        Relationships: [
          {
            foreignKeyName: "audit_log_case_id_fkey";
            columns: ["case_id"];
            isOneToOne: false;
            referencedRelation: "cases";
            referencedColumns: ["id"];
          },
        ];
      };
      case_invites: {
        Row: {
          accepted_at: string | null;
          case_id: string;
          created_at: string;
          email: string;
          id: string;
          invited_by: string;
          role: string;
          token: string;
        };
        Insert: {
          accepted_at?: string | null;
          case_id: string;
          created_at?: string;
          email: string;
          id?: string;
          invited_by: string;
          role?: string;
          token?: string;
        };
        Update: {
          accepted_at?: string | null;
          case_id?: string;
          created_at?: string;
          email?: string;
          id?: string;
          invited_by?: string;
          role?: string;
          token?: string;
        };
        Relationships: [
          {
            foreignKeyName: "case_invites_case_id_fkey";
            columns: ["case_id"];
            isOneToOne: false;
            referencedRelation: "cases";
            referencedColumns: ["id"];
          },
        ];
      };
      case_members: {
        Row: {
          added_at: string;
          case_id: string;
          role: string;
          user_id: string;
        };
        Insert: {
          added_at?: string;
          case_id: string;
          role?: string;
          user_id: string;
        };
        Update: {
          added_at?: string;
          case_id?: string;
          role?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "case_members_case_id_fkey";
            columns: ["case_id"];
            isOneToOne: false;
            referencedRelation: "cases";
            referencedColumns: ["id"];
          },
        ];
      };
      cases: {
        Row: {
          code: string;
          created_at: string;
          description: string | null;
          end_date: string | null;
          id: string;
          location: string | null;
          owner_id: string | null;
          pinned: boolean;
          priority: Database["public"]["Enums"]["case_priority"];
          progress: number;
          risk: number;
          start_date: string | null;
          status: Database["public"]["Enums"]["case_status"];
          tags: string[];
          title: string;
          updated_at: string;
        };
        Insert: {
          code: string;
          created_at?: string;
          description?: string | null;
          end_date?: string | null;
          id?: string;
          location?: string | null;
          owner_id?: string | null;
          pinned?: boolean;
          priority?: Database["public"]["Enums"]["case_priority"];
          progress?: number;
          risk?: number;
          start_date?: string | null;
          status?: Database["public"]["Enums"]["case_status"];
          tags?: string[];
          title: string;
          updated_at?: string;
        };
        Update: {
          code?: string;
          created_at?: string;
          description?: string | null;
          end_date?: string | null;
          id?: string;
          location?: string | null;
          owner_id?: string | null;
          pinned?: boolean;
          priority?: Database["public"]["Enums"]["case_priority"];
          progress?: number;
          risk?: number;
          start_date?: string | null;
          status?: Database["public"]["Enums"]["case_status"];
          tags?: string[];
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      comments: {
        Row: {
          author_id: string;
          body: string;
          case_id: string;
          created_at: string;
          evidence_id: string | null;
          id: string;
          parent_id: string | null;
          updated_at: string;
        };
        Insert: {
          author_id: string;
          body: string;
          case_id: string;
          created_at?: string;
          evidence_id?: string | null;
          id?: string;
          parent_id?: string | null;
          updated_at?: string;
        };
        Update: {
          author_id?: string;
          body?: string;
          case_id?: string;
          created_at?: string;
          evidence_id?: string | null;
          id?: string;
          parent_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "comments_case_id_fkey";
            columns: ["case_id"];
            isOneToOne: false;
            referencedRelation: "cases";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "comments_evidence_id_fkey";
            columns: ["evidence_id"];
            isOneToOne: false;
            referencedRelation: "evidence";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "comments_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "comments";
            referencedColumns: ["id"];
          },
        ];
      };
      detections: {
        Row: {
          bbox: Json | null;
          case_id: string;
          confidence: number | null;
          created_at: string;
          evidence_id: string;
          id: string;
          kind: string;
          label: string | null;
          linked_entity_id: string | null;
          linked_entity_type: string | null;
          metadata: Json | null;
        };
        Insert: {
          bbox?: Json | null;
          case_id: string;
          confidence?: number | null;
          created_at?: string;
          evidence_id: string;
          id?: string;
          kind: string;
          label?: string | null;
          linked_entity_id?: string | null;
          linked_entity_type?: string | null;
          metadata?: Json | null;
        };
        Update: {
          bbox?: Json | null;
          case_id?: string;
          confidence?: number | null;
          created_at?: string;
          evidence_id?: string;
          id?: string;
          kind?: string;
          label?: string | null;
          linked_entity_id?: string | null;
          linked_entity_type?: string | null;
          metadata?: Json | null;
        };
        Relationships: [
          {
            foreignKeyName: "detections_case_id_fkey";
            columns: ["case_id"];
            isOneToOne: false;
            referencedRelation: "cases";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "detections_evidence_id_fkey";
            columns: ["evidence_id"];
            isOneToOne: false;
            referencedRelation: "evidence";
            referencedColumns: ["id"];
          },
        ];
      };
      evidence: {
        Row: {
          ai_entities: Json | null;
          ai_summary: string | null;
          bookmarked: boolean;
          case_id: string;
          created_at: string;
          detections_status: string | null;
          embedding: string | null;
          hash: string | null;
          id: string;
          kind: Database["public"]["Enums"]["file_kind"];
          labels: string[];
          name: string;
          ocr_text: string | null;
          processing: Database["public"]["Enums"]["processing_stage"];
          progress: number;
          size: number;
          status: Database["public"]["Enums"]["evidence_status"];
          storage_path: string | null;
          tags: string[];
          transcript: string | null;
          updated_at: string;
          uploaded_by: string | null;
          version: number;
          metadata: Json | null;
        };
        Insert: {
          ai_entities?: Json | null;
          ai_summary?: string | null;
          bookmarked?: boolean;
          case_id: string;
          created_at?: string;
          detections_status?: string | null;
          embedding?: string | null;
          hash?: string | null;
          id?: string;
          kind?: Database["public"]["Enums"]["file_kind"];
          labels?: string[];
          name: string;
          ocr_text?: string | null;
          processing?: Database["public"]["Enums"]["processing_stage"];
          progress?: number;
          size?: number;
          status?: Database["public"]["Enums"]["evidence_status"];
          storage_path?: string | null;
          tags?: string[];
          transcript?: string | null;
          updated_at?: string;
          uploaded_by?: string | null;
          version?: number;
          metadata?: Json | null;
        };
        Update: {
          ai_entities?: Json | null;
          ai_summary?: string | null;
          bookmarked?: boolean;
          case_id?: string;
          created_at?: string;
          detections_status?: string | null;
          embedding?: string | null;
          hash?: string | null;
          id?: string;
          kind?: Database["public"]["Enums"]["file_kind"];
          labels?: string[];
          name?: string;
          ocr_text?: string | null;
          processing?: Database["public"]["Enums"]["processing_stage"];
          progress?: number;
          size?: number;
          status?: Database["public"]["Enums"]["evidence_status"];
          storage_path?: string | null;
          tags?: string[];
          transcript?: string | null;
          updated_at?: string;
          uploaded_by?: string | null;
          version?: number;
          metadata?: Json | null;
        };
        Relationships: [
          {
            foreignKeyName: "evidence_case_id_fkey";
            columns: ["case_id"];
            isOneToOne: false;
            referencedRelation: "cases";
            referencedColumns: ["id"];
          },
        ];
      };
      locations: {
        Row: {
          address: string | null;
          case_id: string;
          created_at: string;
          id: string;
          kind: string | null;
          lat: number | null;
          lng: number | null;
          name: string;
          notes: string | null;
        };
        Insert: {
          address?: string | null;
          case_id: string;
          created_at?: string;
          id?: string;
          kind?: string | null;
          lat?: number | null;
          lng?: number | null;
          name: string;
          notes?: string | null;
        };
        Update: {
          address?: string | null;
          case_id?: string;
          created_at?: string;
          id?: string;
          kind?: string | null;
          lat?: number | null;
          lng?: number | null;
          name?: string;
          notes?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "locations_case_id_fkey";
            columns: ["case_id"];
            isOneToOne: false;
            referencedRelation: "cases";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications: {
        Row: {
          body: string | null;
          case_id: string | null;
          created_at: string;
          id: string;
          kind: string;
          read: boolean;
          title: string;
          user_id: string;
        };
        Insert: {
          body?: string | null;
          case_id?: string | null;
          created_at?: string;
          id?: string;
          kind: string;
          read?: boolean;
          title: string;
          user_id: string;
        };
        Update: {
          body?: string | null;
          case_id?: string | null;
          created_at?: string;
          id?: string;
          kind?: string;
          read?: boolean;
          title?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_case_id_fkey";
            columns: ["case_id"];
            isOneToOne: false;
            referencedRelation: "cases";
            referencedColumns: ["id"];
          },
        ];
      };
      organizations: {
        Row: {
          case_id: string;
          country: string | null;
          created_at: string;
          id: string;
          name: string;
          risk: number | null;
          type: string | null;
        };
        Insert: {
          case_id: string;
          country?: string | null;
          created_at?: string;
          id?: string;
          name: string;
          risk?: number | null;
          type?: string | null;
        };
        Update: {
          case_id?: string;
          country?: string | null;
          created_at?: string;
          id?: string;
          name?: string;
          risk?: number | null;
          type?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "organizations_case_id_fkey";
            columns: ["case_id"];
            isOneToOne: false;
            referencedRelation: "cases";
            referencedColumns: ["id"];
          },
        ];
      };
      people: {
        Row: {
          alias: string | null;
          case_id: string;
          created_at: string;
          email: string | null;
          id: string;
          location: string | null;
          name: string;
          organization: string | null;
          phone: string | null;
          risk: number | null;
          role: string | null;
        };
        Insert: {
          alias?: string | null;
          case_id: string;
          created_at?: string;
          email?: string | null;
          id?: string;
          location?: string | null;
          name: string;
          organization?: string | null;
          phone?: string | null;
          risk?: number | null;
          role?: string | null;
        };
        Update: {
          alias?: string | null;
          case_id?: string;
          created_at?: string;
          email?: string | null;
          id?: string;
          location?: string | null;
          name?: string;
          organization?: string | null;
          phone?: string | null;
          risk?: number | null;
          role?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "people_case_id_fkey";
            columns: ["case_id"];
            isOneToOne: false;
            referencedRelation: "cases";
            referencedColumns: ["id"];
          },
        ];
      };
      processing_jobs: {
        Row: {
          case_id: string;
          completed_at: string | null;
          created_at: string;
          error: string | null;
          evidence_id: string;
          id: string;
          message: string | null;
          progress: number;
          result: Json | null;
          stage: string;
          started_at: string | null;
          status: string;
          updated_at: string;
          error_message: string | null;
        };
        Insert: {
          case_id: string;
          completed_at?: string | null;
          created_at?: string;
          error?: string | null;
          evidence_id: string;
          id?: string;
          message?: string | null;
          progress?: number;
          result?: Json | null;
          stage: string;
          started_at?: string | null;
          status?: string;
          updated_at?: string;
          error_message?: string | null;
        };
        Update: {
          case_id?: string;
          completed_at?: string | null;
          created_at?: string;
          error?: string | null;
          evidence_id?: string;
          id?: string;
          message?: string | null;
          progress?: number;
          result?: Json | null;
          stage?: string;
          started_at?: string | null;
          status?: string;
          updated_at?: string;
          error_message?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "processing_jobs_case_id_fkey";
            columns: ["case_id"];
            isOneToOne: false;
            referencedRelation: "cases";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "processing_jobs_evidence_id_fkey";
            columns: ["evidence_id"];
            isOneToOne: false;
            referencedRelation: "evidence";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_color: string | null;
          avatar_url: string | null;
          created_at: string;
          display_name: string;
          email: string | null;
          id: string;
          initials: string | null;
          organization: string | null;
          updated_at: string;
        };
        Insert: {
          avatar_color?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          display_name?: string;
          email?: string | null;
          id: string;
          initials?: string | null;
          organization?: string | null;
          updated_at?: string;
        };
        Update: {
          avatar_color?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          display_name?: string;
          email?: string | null;
          id?: string;
          initials?: string | null;
          organization?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      relationships: {
        Row: {
          case_id: string;
          confidence: number | null;
          created_at: string;
          id: string;
          label: string | null;
          source_id: string;
          source_type: string;
          target_id: string;
          target_type: string;
          weight: number | null;
        };
        Insert: {
          case_id: string;
          confidence?: number | null;
          created_at?: string;
          id?: string;
          label?: string | null;
          source_id: string;
          source_type: string;
          target_id: string;
          target_type: string;
          weight?: number | null;
        };
        Update: {
          case_id?: string;
          confidence?: number | null;
          created_at?: string;
          id?: string;
          label?: string | null;
          source_id?: string;
          source_type?: string;
          target_id?: string;
          target_type?: string;
          weight?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "relationships_case_id_fkey";
            columns: ["case_id"];
            isOneToOne: false;
            referencedRelation: "cases";
            referencedColumns: ["id"];
          },
        ];
      };
      reports: {
        Row: {
          author_id: string | null;
          case_id: string;
          created_at: string;
          id: string;
          pages: number | null;
          status: Database["public"]["Enums"]["report_status"];
          storage_path: string | null;
          summary: string | null;
          template: string;
          title: string;
        };
        Insert: {
          author_id?: string | null;
          case_id: string;
          created_at?: string;
          id?: string;
          pages?: number | null;
          status?: Database["public"]["Enums"]["report_status"];
          storage_path?: string | null;
          summary?: string | null;
          template: string;
          title: string;
        };
        Update: {
          author_id?: string | null;
          case_id?: string;
          created_at?: string;
          id?: string;
          pages?: number | null;
          status?: Database["public"]["Enums"]["report_status"];
          storage_path?: string | null;
          summary?: string | null;
          template?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reports_case_id_fkey";
            columns: ["case_id"];
            isOneToOne: false;
            referencedRelation: "cases";
            referencedColumns: ["id"];
          },
        ];
      };
      saved_views: {
        Row: {
          created_at: string;
          id: string;
          kind: string;
          name: string;
          query: Json;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          kind: string;
          name: string;
          query?: Json;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          kind?: string;
          name?: string;
          query?: Json;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      tasks: {
        Row: {
          assignee_id: string | null;
          case_id: string;
          checklist: Json;
          comments_count: number;
          created_at: string;
          description: string | null;
          due_date: string | null;
          id: string;
          priority: Database["public"]["Enums"]["case_priority"];
          status: Database["public"]["Enums"]["task_status"];
          title: string;
          updated_at: string;
        };
        Insert: {
          assignee_id?: string | null;
          case_id: string;
          checklist?: Json;
          comments_count?: number;
          created_at?: string;
          description?: string | null;
          due_date?: string | null;
          id?: string;
          priority?: Database["public"]["Enums"]["case_priority"];
          status?: Database["public"]["Enums"]["task_status"];
          title: string;
          updated_at?: string;
        };
        Update: {
          assignee_id?: string | null;
          case_id?: string;
          checklist?: Json;
          comments_count?: number;
          created_at?: string;
          description?: string | null;
          due_date?: string | null;
          id?: string;
          priority?: Database["public"]["Enums"]["case_priority"];
          status?: Database["public"]["Enums"]["task_status"];
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tasks_case_id_fkey";
            columns: ["case_id"];
            isOneToOne: false;
            referencedRelation: "cases";
            referencedColumns: ["id"];
          },
        ];
      };
      timeline_events: {
        Row: {
          actor: string | null;
          case_id: string;
          confidence: number | null;
          created_at: string;
          description: string | null;
          id: string;
          kind: string;
          linked_files: string[];
          location: string | null;
          title: string;
          ts: string;
        };
        Insert: {
          actor?: string | null;
          case_id: string;
          confidence?: number | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          kind?: string;
          linked_files?: string[];
          location?: string | null;
          title: string;
          ts: string;
        };
        Update: {
          actor?: string | null;
          case_id?: string;
          confidence?: number | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          kind?: string;
          linked_files?: string[];
          location?: string | null;
          title?: string;
          ts?: string;
        };
        Relationships: [
          {
            foreignKeyName: "timeline_events_case_id_fkey";
            columns: ["case_id"];
            isOneToOne: false;
            referencedRelation: "cases";
            referencedColumns: ["id"];
          },
        ];
      };
      user_roles: {
        Row: {
          created_at: string;
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
      vehicles: {
        Row: {
          case_id: string;
          color: string | null;
          created_at: string;
          id: string;
          make: string | null;
          model: string | null;
          owner: string | null;
          plate: string;
          sightings: number | null;
          year: number | null;
        };
        Insert: {
          case_id: string;
          color?: string | null;
          created_at?: string;
          id?: string;
          make?: string | null;
          model?: string | null;
          owner?: string | null;
          plate: string;
          sightings?: number | null;
          year?: number | null;
        };
        Update: {
          case_id?: string;
          color?: string | null;
          created_at?: string;
          id?: string;
          make?: string | null;
          model?: string | null;
          owner?: string | null;
          plate?: string;
          sightings?: number | null;
          year?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "vehicles_case_id_fkey";
            columns: ["case_id"];
            isOneToOne: false;
            referencedRelation: "cases";
            referencedColumns: ["id"];
          },
        ];
      };
      communication_events: {
        Row: {
          id: string;
          case_id: string;
          evidence_id: string | null;
          sender: string;
          recipients: string[];
          channel: string;
          ts: string;
          message_text: string | null;
          subject: string | null;
          thread_id: string | null;
          attachment_count: number;
          meta: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          case_id: string;
          evidence_id?: string | null;
          sender: string;
          recipients?: string[];
          channel?: string;
          ts: string;
          message_text?: string | null;
          subject?: string | null;
          thread_id?: string | null;
          attachment_count?: number;
          meta?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          case_id?: string;
          evidence_id?: string | null;
          sender?: string;
          recipients?: string[];
          channel?: string;
          ts?: string;
          message_text?: string | null;
          subject?: string | null;
          thread_id?: string | null;
          attachment_count?: number;
          meta?: Json;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "communication_events_case_id_fkey";
            columns: ["case_id"];
            isOneToOne: false;
            referencedRelation: "cases";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "communication_events_evidence_id_fkey";
            columns: ["evidence_id"];
            isOneToOne: false;
            referencedRelation: "evidence";
            referencedColumns: ["id"];
          },
        ];
      };
      analysis_findings: {
        Row: {
          id: string;
          case_id: string;
          kind: Database["public"]["Enums"]["finding_kind"];
          title: string;
          description: string | null;
          confidence: number;
          severity: string;
          evidence_ids: string[];
          timeline_ids: string[];
          entity_refs: Json;
          meta: Json;
          dismissed: boolean;
          dismissed_by: string | null;
          dismissed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          case_id: string;
          kind: Database["public"]["Enums"]["finding_kind"];
          title: string;
          description?: string | null;
          confidence?: number;
          severity?: string;
          evidence_ids?: string[];
          timeline_ids?: string[];
          entity_refs?: Json;
          meta?: Json;
          dismissed?: boolean;
          dismissed_by?: string | null;
          dismissed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          case_id?: string;
          kind?: Database["public"]["Enums"]["finding_kind"];
          title?: string;
          description?: string | null;
          confidence?: number;
          severity?: string;
          evidence_ids?: string[];
          timeline_ids?: string[];
          entity_refs?: Json;
          meta?: Json;
          dismissed?: boolean;
          dismissed_by?: string | null;
          dismissed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "analysis_findings_case_id_fkey";
            columns: ["case_id"];
            isOneToOne: false;
            referencedRelation: "cases";
            referencedColumns: ["id"];
          },
        ];
      };
      entity_resolution_candidates: {
        Row: {
          id: string;
          case_id: string;
          entity_a_id: string;
          entity_a_kind: string;
          entity_a_label: string;
          entity_b_id: string;
          entity_b_kind: string;
          entity_b_label: string;
          match_score: number;
          signals: Json;
          conflicts: Json;
          decision: Database["public"]["Enums"]["resolution_decision"];
          decided_by: string | null;
          decided_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          case_id: string;
          entity_a_id: string;
          entity_a_kind: string;
          entity_a_label: string;
          entity_b_id: string;
          entity_b_kind: string;
          entity_b_label: string;
          match_score: number;
          signals?: Json;
          conflicts?: Json;
          decision?: Database["public"]["Enums"]["resolution_decision"];
          decided_by?: string | null;
          decided_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          case_id?: string;
          entity_a_id?: string;
          entity_a_kind?: string;
          entity_a_label?: string;
          entity_b_id?: string;
          entity_b_kind?: string;
          entity_b_label?: string;
          match_score?: number;
          signals?: Json;
          conflicts?: Json;
          decision?: Database["public"]["Enums"]["resolution_decision"];
          decided_by?: string | null;
          decided_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "entity_resolution_candidates_case_id_fkey";
            columns: ["case_id"];
            isOneToOne: false;
            referencedRelation: "cases";
            referencedColumns: ["id"];
          },
        ];
      };
      custody_events: {
        Row: {
          id: string;
          evidence_id: string;
          case_id: string;
          actor_id: string | null;
          verb: Database["public"]["Enums"]["custody_verb"];
          note: string | null;
          hash_match: boolean | null;
          ip_address: string | null;
          meta: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          evidence_id: string;
          case_id: string;
          actor_id?: string | null;
          verb: Database["public"]["Enums"]["custody_verb"];
          note?: string | null;
          hash_match?: boolean | null;
          ip_address?: string | null;
          meta?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          evidence_id?: string;
          case_id?: string;
          actor_id?: string | null;
          verb?: Database["public"]["Enums"]["custody_verb"];
          note?: string | null;
          hash_match?: boolean | null;
          ip_address?: string | null;
          meta?: Json;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "custody_events_evidence_id_fkey";
            columns: ["evidence_id"];
            isOneToOne: false;
            referencedRelation: "evidence";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "custody_events_case_id_fkey";
            columns: ["case_id"];
            isOneToOne: false;
            referencedRelation: "cases";
            referencedColumns: ["id"];
          },
        ];
      };
      assistant_conversations: {
        Row: {
          id: string;
          user_id: string;
          case_id: string | null;
          title: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          case_id?: string | null;
          title?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          case_id?: string | null;
          title?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "assistant_conversations_case_id_fkey";
            columns: ["case_id"];
            isOneToOne: false;
            referencedRelation: "cases";
            referencedColumns: ["id"];
          },
        ];
      };
      assistant_messages: {
        Row: {
          id: string;
          conversation_id: string;
          role: "user" | "assistant";
          content: string;
          sources: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          role: "user" | "assistant";
          content: string;
          sources?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          conversation_id?: string;
          role?: "user" | "assistant";
          content?: string;
          sources?: Json;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "assistant_messages_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "assistant_conversations";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      is_admin: { Args: { _user_id: string }; Returns: boolean };
      is_case_member: {
        Args: { _case_id: string; _user_id: string };
        Returns: boolean;
      };
      match_evidence: {
        Args: {
          exclude_id?: string;
          match_count?: number;
          query_embedding: string;
        };
        Returns: {
          case_id: string;
          id: string;
          kind: string;
          name: string;
          similarity: number;
        }[];
      };
    };
    Enums: {
      app_role: "administrator" | "investigator" | "analyst" | "viewer" | "guest";
      case_priority: "low" | "medium" | "high" | "critical";
      case_status: "open" | "active" | "pending" | "closed" | "archived";
      evidence_status: "new" | "verified" | "flagged" | "chain-broken";
      file_kind:
        | "image"
        | "video"
        | "audio"
        | "pdf"
        | "document"
        | "spreadsheet"
        | "email"
        | "archive"
        | "log"
        | "text"
        | "other";
      processing_stage: "uploaded" | "queued" | "processing" | "completed" | "failed" | "cancelled";
      report_status: "draft" | "generating" | "ready";
      task_status: "todo" | "in-progress" | "review" | "done";
      finding_kind:
        | "gap"
        | "contradiction"
        | "spike"
        | "silence"
        | "anomaly"
        | "duplicate"
        | "new_connection"
        | "suspicious_sequence"
        | "risk_flag"
        | "recommendation";
      resolution_decision: "pending" | "merged" | "rejected";
      custody_verb:
        | "uploaded"
        | "viewed"
        | "downloaded"
        | "analysed"
        | "annotated"
        | "exported"
        | "hash_verified"
        | "shared"
        | "redacted"
        | "deleted";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["administrator", "investigator", "analyst", "viewer", "guest"],
      case_priority: ["low", "medium", "high", "critical"],
      case_status: ["open", "active", "pending", "closed", "archived"],
      evidence_status: ["new", "verified", "flagged", "chain-broken"],
      file_kind: [
        "image",
        "video",
        "audio",
        "pdf",
        "document",
        "spreadsheet",
        "email",
        "archive",
        "log",
        "text",
        "other",
      ],
      processing_stage: ["uploaded", "queued", "processing", "completed", "failed", "cancelled"],
      report_status: ["draft", "generating", "ready"],
      task_status: ["todo", "in-progress", "review", "done"],
    },
  },
} as const;
