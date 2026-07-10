# EVIDENCE OS — CASE ZERO DATASET SPECIFICATION

This document outlines the **Case Zero** synthetic investigation dataset, code-named **Operation Vanishing Ledger**.

---

## 1. Objective

Provide a self-contained, reproducible forensic dataset to demonstrate EVIDENCE OS capabilities in mixed-evidence parsing, timeline synchronization, and provenance graphing.

## 2. Actors & Identities

- **Maya Rao**: Lead Accountant at Kavya Systems Pvt Ltd.
- **Arjun Mehta**: Operations Manager at Kavya Systems Pvt Ltd.
- **Neel Kapoor**: Logistics Liaison at Orion Logistics.
- **Kavya Systems Pvt Ltd**: Fictional consulting company based in Mumbai, India.
- **Orion Logistics**: Fictional transport contractor.
- **MH-00-XX-0000**: Fictional transit van registered under Orion Logistics.

## 3. Clue Mapping

The dataset contains a sequence of intentional clues:

1. **Access Log (`access_log.csv`)**: Registers Maya Rao leaving the lobby at 19:30, but returning to badge into the Server Room at 20:41.
2. **Email Export (`emails_export.json`)**: Maya Rao claims in an email to Arjun Mehta at 19:45 that she is leaving the office at 19:30 and will not return.
3. **Chat Export (`chats_export.json`)**: Shows Neel Kapoor requesting Maya Rao to meet at the server room entry at 20:25 to "clear the ledger".
4. **Compliance Memo (`Financial_Ledger_Memo.pdf`)**: References a suspicious balance adjustment of $500,000 made on behalf of Orion Logistics.
5. **CCTV Metadata (`server_room_cctv.mp4`)**: Scene change event recorded at 20:42, confirming physical server entry within 1 minute of Maya's badge log.
