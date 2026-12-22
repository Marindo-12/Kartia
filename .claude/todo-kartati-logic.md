# Kartati Core Logic Implementation Plan

## Phase 1: Dual Counter System (Points + Merit Score)
- [ ] Update Prisma schema: Add `meritScore` to User, add `source`, `validatorId`, `ruleId` to Transaction
- [ ] Create MeritScore service for calculations
- [ ] Update balance computation to separate points vs merit
- [ ] Add levels (Bronze/Silver/Gold) based on merit score

## Phase 2: Rule Engine for Automated Point Allocation
- [ ] Create Rule model in Prisma (eventType, points, conditions, hierarchy)
- [ ] Create RuleEngine service for evaluating rules
- [ ] Create Attendance service with rule-based point allocation
- [ ] Add teacher budgets and daily caps
- [ ] Add series bonuses (consecutive attendance)
- [ ] Add progressive penalty scale
- [ ] Add 48-hour contestation window

## Phase 3: Point Sources & Validation Tracking
- [ ] Extend Transaction with source, validatorId, validationMethod, metadata
- [ ] Create audit log model for manual modifications
- [ ] Update all point-granting APIs to use structured sources

## Phase 4: Security & Anti-Fraud
- [ ] Add audit log for all manual changes
- [ ] Add anomaly detection (duplicate scans, rapid transactions)
- [ ] Add card blocking with instant propagation
- [ ] Add offline mode token structure

## Phase 5: Company Module
- [ ] Add Company model, Event model, EventParticipation model
- [ ] Create company event API (hackathons, challenges)
- [ ] Add ranking system with prize distribution
- [ ] Add verified portfolio for recruitment
- [ ] Add student consent for profile sharing

## Phase 6: Student-to-Student Store
- [ ] Extend Product model for student sellers
- [ ] Add moderation queue for student listings
- [ ] Add seller ratings and reporting
- [ ] Add commission on student sales
- [ ] Add NFC handshake for delivery confirmation

## Phase 7: Parent & Minor Features
- [ ] Add Parent model (linked to student)
- [ ] Add spending limits and card blocking for parents
- [ ] Add attendance/spending dashboard for parents
- [ ] Add age-appropriate restrictions (no negative points for primary)

## Phase 8: Gamification & Engagement
- [ ] Add Level model (Bronze/Silver/Gold thresholds)
- [ ] Add Streak tracking
- [ ] Add Season/Mission system
- [ ] Add Team points (clubs, classes, group projects)
- [ ] Add Alumni mentorship points

## Phase 9: Certificates Enhancement
- [ ] Add digital signature to certificates
- [ ] Add public QR verification endpoint
- [ ] Add certificate templates
- [ ] Add verified portfolio export

## Phase 10: Access Control & Partners
- [ ] Add AccessPoint model (doors, library, printers)
- [ ] Add MerchantPartner model
- [ ] Add NFC reader management
