---
name: nocobase-app-plugin-user-sync
description: Development draft for the App-facing capabilities of User Sync; replace this description with concrete Agent trigger conditions before synchronization.
---

# User Sync

> Development draft: replace every instruction below with verified, implemented behavior before registering this plugin with an App. Do not synchronize placeholder claims.

## Use this Skill when

Describe the App-level user outcome that should trigger this Skill. State when the Agent should not use it.

## Public surfaces

List only stable package exports, routes, services, jobs, schema requirements, or UI Library items that actually exist.

- Client components: document each public package export, required props, and where the App should place it. Do not imply that a direct component import requires Client plugin registration.
- Client routes: document the implemented App path, navigation entry, and access conditions.
- Client ServiceProviders: document registered services, lifecycle side effects, and how an Agent can verify them.
- Server ServiceProviders: document any public `ServiceToken` export and the supported Server-to-Server workflow.
- Server routes: document every implemented method and path, plus its authentication and authorization boundary.
- Database: document only App-visible schema prerequisites and lifecycle constraints; do not copy migration implementation details.

## Prerequisites

List required plugin registration, authentication, permissions, configuration, and data.

## App workflow

Give the shortest ordered workflow an App Agent can execute. Identify which files or UI surfaces belong to the App and which belong to the plugin.

## Ownership

State what the plugin owns, what the App may customize, and whether generated or materialized files may be edited.

## Permissions and constraints

State authentication and authorization requirements separately. Document important unsupported behavior and failure modes.

## Verification

List observable checks that prove the integration works. Verify behavioral claims in the target App; Skill synchronization alone proves only that the files match.
