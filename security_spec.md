# Truth Lens Security Specification

## Data Invariants
- Every verification must be tied to a valid `userId`.
- Users can only read/write their own profiles and histories.
- Usage count can only be incremented or updated by the owner.
- Timestamps must be server-generated.

## The Dirty Dozen Payloads (Rejections)
1.  **Identity Spoofing**: Attempt to create a profile for `uid: "alice"` while authenticated as `uid: "bob"`. (REJECTED by `isOwner(userId)`)
2.  **Usage Injection**: Attempt to set `usageCount: -5` or a non-integer. (REJECTED by `isValidUser()`)
3.  **Shadow Fields**: Adding `isAdmin: true` to a profile update. (REJECTED by `affectedKeys().hasOnly()`)
4.  **History Theft**: Querying `verifications` where `userId != request.auth.uid`. (REJECTED by `resource.data.userId == request.auth.uid`)
5.  **Timestamp Forgery**: Creating a verification with a client-provided future timestamp. (REJECTED by `request.time` check)
6.  **Type Poisoning**: Sending a 1MB string into `sourceType`. (REJECTED by `in` enumeration check)
7.  **Unauthenticated Access**: Trying to list verifications without signing in. (REJECTED by `isSignedIn()`)
8.  **Orphaned History**: Creating a verification for another user's ID. (REJECTED by `data.userId == request.auth.uid`)
9.  **Bulk Read Attempt**: Listing all users in the system. (REJECTED by default deny)
10. **State Corruption**: Updating a verification document after it's been created (immutability). (REJECTED by missing update check)
11. **Guest Data Injection**: Attempting to write guest data to Firestore without auth. (REJECTED by `isSignedIn()`)
12. **Email Verification Spoofing**: (Not explicitly implemented in rules yet, but auth is required).

## Audit Report
- **Identity Spoofing**: Secured via `isOwner` and `userId` mapping.
- **Resource Poisoning**: Basic type checks and key constraints in place.
- **Query Enforcer**: List rules explicitly check `resource.data.userId`.
