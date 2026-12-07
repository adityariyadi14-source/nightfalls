# Firebase setup for friends

Friends, friend requests, likes, follows and invites go through Firebase (`src/client/lib/socialCloud.ts`).
Until this is set up, the game falls back to phone-to-phone, so nothing breaks in the meantime.

## 1. Turn on anonymous sign-in
Firebase console → **Authentication** → **Sign-in method** → **Add new provider** → **Anonymous** → **Enable** → **Save**.
(Guests get an invisible anonymous login for friends only; their own Google/email account sign-in is untouched.)

## 2. Firestore rules
Firebase console → **Firestore Database** → **Rules** → replace everything with the rules below → **Publish**.

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // the cloud save: each account reads and writes only its own
    match /users/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }

    // ---- friends -------------------------------------------------------------
    // A device owns a friend code once it has proven the code's secret (a claim).
    function owns(fid) {
      return request.auth != null
        && exists(/databases/$(database)/documents/fclaims/$(fid + '_' + request.auth.uid));
    }

    // the secret of each friend code: written once, never readable
    match /fkeys/{fid} {
      allow create: if request.auth != null
        && fid.matches('^[a-z0-9]{6,16}$')
        && request.resource.data.keys().hasOnly(['secret'])
        && request.resource.data.secret is string
        && request.resource.data.secret.size() >= 16;
    }

    // a device proving it knows a code's secret
    match /fclaims/{id} {
      allow create: if request.auth != null
        && request.resource.data.keys().hasOnly(['fid', 'secret'])
        && id == request.resource.data.fid + '_' + request.auth.uid
        && exists(/databases/$(database)/documents/fkeys/$(request.resource.data.fid))
        && get(/databases/$(database)/documents/fkeys/$(request.resource.data.fid)).data.secret == request.resource.data.secret;
    }

    // public profiles: anyone in the game can look, only the owner can change
    match /profiles/{fid} {
      allow read: if request.auth != null;
      allow create, update: if owns(fid) && request.resource.data.fid == fid;
    }

    // redeem codes: made by hand in the console; a code can be read only by typing it exactly (no listing)
    match /codes/{code} {
      allow get: if request.auth != null;
    }

    // inboxes: anyone can leave a request, like, follow or invite (as themselves); only the owner reads them
    match /inbox/{fid}/items/{item} {
      allow read, delete: if owns(fid);
      allow create: if request.auth != null
        && owns(request.resource.data.from)
        && request.resource.data.kind in ['request', 'like', 'unlike', 'follow', 'unfollow', 'invite'];
    }
  }
}
```

If your current rules have more than the `users` block (anything you added yourself), keep those parts too.

## Cost
Free (Spark) plan limits per day: 50,000 reads, 20,000 writes, 20,000 deletes. Each open game writes its
profile about every 2 minutes and when it changes; opening the Friends screen reads one profile per friend.

## Redeem codes
Firestore → Data → **Start collection** `codes` (first time only) → **Add document**:
- Document ID: the code in CAPITALS, e.g. `NATAL2026`
- Fields (all optional): `stardust` (number), `enh` (number, Enhanced Fates), `std` (number, Standard Fates),
  `gingerbread` (number), `item` (string, a skin id), `expires` (string `2026-12-31`, last day it works),
  `label` (string, a note shown to the player).
Each account can use a code once.
