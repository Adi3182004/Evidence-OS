MASTER PROMPT – Build "EVIDENCE OS"

You are a Principal Software Architect, Senior Full Stack Engineer, UX Designer, Product Designer, Database Architect, and Enterprise SaaS Engineer.

Build a production-quality web application called EVIDENCE OS.

This is NOT a prototype.

This is NOT a landing page.

This is NOT a demo.

Design the application exactly like a commercial enterprise investigation platform used by digital forensics teams, corporate security, journalists, insurance investigators, compliance teams, cybersecurity analysts, and law enforcement.

The application must look modern, premium, responsive, scalable, and ready for future AI integration.

IMPORTANT

Do NOT fake AI features.

Whenever an advanced AI capability cannot be implemented directly, create:

complete UI

database models

API endpoints

service interfaces

placeholder backend functions

loading states

progress indicators

mock demo data

Design everything so another backend can later replace placeholder logic without changing the UI.

Never remove features because they are difficult.

If a feature cannot actually work yet, create the complete workflow with placeholder services.

DESIGN STYLE

Use a premium enterprise SaaS design.

Dark mode.

Glassmorphism where appropriate.

Minimal animations.

Professional typography.

Large dashboard.

Responsive.

Modern navigation.

Excellent UX.

No childish colors.

Everything should feel comparable to Palantir, Notion, Linear, or modern enterprise intelligence software.

AUTHENTICATION

Implement

Login

Register

Forgot Password

Email Verification flow

Organization

Team Members

Roles

Permissions

Roles

Administrator

Investigator

Analyst

Viewer

Guest

DASHBOARD

Dashboard should include

Recent investigations

Cases

Recent uploads

AI processing queue

Timeline preview

Evidence summary

Storage usage

Recent activity

Notifications

Quick actions

Statistics

Charts

Heatmaps

Recent reports

Pinned investigations

System status

CASE MANAGEMENT

Users can create unlimited investigations.

Each case contains

Title

Description

Priority

Status

Owner

Tags

Location

Start Date

End Date

Evidence

Notes

Timeline

Reports

People

Vehicles

Organizations

Documents

Media

Relationships

Activity

Every investigation has its own workspace.

FILE MANAGEMENT

Support uploads for

Images

Videos

Audio

PDF

Word

Excel

CSV

JSON

ZIP

Emails

Text

Logs

Other files

Show

Preview

Metadata

Version

File size

Owner

Upload date

Hash placeholder

Status

Processing status

Search

Filtering

Sorting

Bulk actions

Folders

Collections

Labels

Bookmarks

Favorites

MEDIA VIEWER

Create viewers for

Images

Videos

Audio

PDF

Documents

Metadata

Annotations

Bookmarks

Evidence notes

Side panels

Fullscreen mode

Zoom

Frame navigation

Timeline markers

TIMELINE

Create a powerful interactive timeline.

Users should be able to

Zoom

Filter

Search

Group

Collapse

Expand

Highlight

Pin

Compare

Drag

Jump to date

Timeline cards should support

Images

Documents

Videos

Notes

Evidence

Locations

People

Events

Hover preview

KNOWLEDGE GRAPH

Build an interactive graph visualization.

Nodes include

People

Organizations

Vehicles

Phones

Emails

Documents

Locations

Events

Evidence

Files

Cases

Connections

Relationships

Allow

Zoom

Pan

Expand

Collapse

Search

Filter

Highlight

Group

Node details

Relationship details

SEARCH

Global search across everything.

Support

Text search

Filters

Tags

Date

Case

Media type

Evidence type

Location

Person

Organization

Vehicle

Saved searches

Recent searches

Advanced search builder

REPORTS

Generate report templates.

Executive Summary

Timeline Report

Evidence Report

Media Report

Case Summary

Activity Report

Relationship Report

Risk Report

PDF export

Print view

Share link

INVESTIGATION WORKSPACE

Each investigation should have

Overview

Evidence

Timeline

Graph

Media

Notes

Tasks

People

Organizations

Vehicles

Locations

Reports

Settings

Activity

Audit

TASK MANAGEMENT

Tasks

Assignments

Comments

Priority

Status

Due date

Attachments

Checklist

Notifications

COLLABORATION

Team comments

Mentions

Activity feed

Live updates

Notifications

Read status

Assignments

Shared investigations

NOTIFICATIONS

Real-time notification system.

Processing completed

New upload

New comment

Report ready

Team mention

Investigation updated

SETTINGS

Organization settings

Theme

Profile

Notifications

Storage

API Keys

Security

Sessions

Preferences

Audit Logs

Integrations

API STRUCTURE

Create backend service interfaces for

OCR Service

Vision Service

Speech Service

Video Analysis Service

Timeline Engine

Knowledge Graph Engine

Evidence Engine

Object Detection Service

Face Detection Service

License Plate Recognition

Document Parser

Audio Transcription

Risk Analysis

Report Generator

Case Recommendation Engine

These should expose clean REST endpoints with placeholder implementations.

PROCESSING PIPELINE

Create a processing queue.

Each uploaded file should move through

Uploaded

Queued

Processing

Completed

Failed

Cancelled

Display detailed progress.

AI PLACEHOLDERS

Create UI and service placeholders for

OCR

Object Detection

Face Detection

Person Tracking

Vehicle Tracking

Scene Detection

Audio Transcription

Document Understanding

Entity Extraction

Knowledge Graph Generation

Timeline Reconstruction

Evidence Correlation

Contradiction Detection

Duplicate Detection

Suspicious Pattern Detection

Risk Scoring

Automatic Summaries

Natural Language Search

Every placeholder should have a mock implementation and a clearly separated service layer.

DATABASE

Design a scalable relational database including

Users

Organizations

Cases

Evidence

Files

Timeline Events

Graph Nodes

Graph Relationships

Tasks

Reports

Comments

Notifications

Settings

Tags

Locations

Media

Vehicles

People

Organizations

Documents

Processing Jobs

Audit Logs

Bookmarks

Saved Searches

API Keys

Indexes

Foreign keys

Validation

DEMO DATA

Populate realistic sample investigations.

Include

Documents

Videos

Photos

Timeline events

Graph nodes

Reports

Evidence

Tasks

Comments

Notifications

Everything should appear fully functional using demo data.

CODE QUALITY

Use a clean architecture.

Separate UI, services, models, routes, components, utilities, hooks, API clients, configuration, and shared types.

Avoid hardcoded values.

Use reusable components.

Keep the project modular so future AI services can replace mock implementations without changing the frontend.

FINAL GOAL

The finished application should feel like a polished enterprise intelligence platform.

Every screen should exist.

Every workflow should be navigable.

Every advanced AI feature should have a complete UI, data model, API contract, loading states, mock data, and placeholder service, even if the intelligence is not implemented yet.

The project must be easy for another coding agent to extend into a production-grade AI investigation platform by replacing placeholder services with real implementations.
