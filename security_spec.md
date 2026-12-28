# MacroBlocks Firestore Security Specification

## Data Invariants
1. Every document in `/portfolios/{portfolioId}` MUST belong to a verified Firebase Auth user (`ownerId == request.auth.uid`), and `ownerId` + `createdAt` are immutable after creation.
2. Portfolio `list` queries MUST explicitly filter `where('ownerId', '==', request.auth.uid)` so users can never enumerate another user's saved portfolios.
3. Every document in `/companies/{ticker}` represents canonical ticker research metadata. Single-document `get` reads are allowed by ticker key; open collection `list` scraping is denied. Writes (`create`/`update`) require a verified authenticated user, strict field allowlisting, bounded sizes, immutable `ticker` and `createdAt`, `updatedBy == request.auth.uid`, and `updatedAt == request.time`.
4. All document IDs (`ticker`, `portfolioId`) must satisfy `isValidId()` (`<= 128` chars, safe alphanumeric/hyphen/underscore/dot rules).
5. All string fields enforce explicit `.size()` bounds, and all arrays enforce bounded `.size()` limits to prevent payload exhaustion.

## Dirty Dozen Adversarial Payloads
1. **Unauthenticated portfolio read**: GET `/portfolios/p1` with `auth == null` -> DENIED.
2. **Cross-user portfolio read**: GET `/portfolios/p1` (`ownerId: 'alice'`) as `'bob'` -> DENIED.
3. **Unfiltered portfolio list**: LIST `/portfolios` without `ownerId == uid` -> DENIED.
4. **Portfolio ownerId spoofing on create**: CREATE `/portfolios/p2` with `ownerId: 'alice'` as `'bob'` -> DENIED.
5. **Portfolio ownerId hijacking on update**: UPDATE `/portfolios/p1` changing `ownerId` -> DENIED.
6. **Portfolio shadow field injection**: CREATE `/portfolios/p2` with extra `isAdmin: true` -> DENIED.
7. **Portfolio forged timestamp**: CREATE `/portfolios/p2` with client `createdAt` != `request.time` -> DENIED.
8. **Unverified email company write**: CREATE `/companies/NVDA` with `email_verified: false` -> DENIED.
9. **Company ticker mismatch / mutation**: UPDATE `/companies/NVDA` changing `ticker` to `'AAPL'` -> DENIED.
10. **Oversized company name / poisoning**: CREATE `/companies/NVDA` with 500-char `name` -> DENIED.
11. **Oversized ID poisoning**: GET `/portfolios/` + 200-char ID -> DENIED.
12. **Blanket company list scraping**: LIST `/companies` -> DENIED.
