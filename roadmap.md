# Priority 1: Correctness / State Bugs

- [x] Fix inability to return to #liveView on 1-turn cases
- [ ] Test browser refresh and “New Chat” scenarios
- [ ] Add reliable return-to-#liveView feature
- [ ] Separate chats by user / refactor DB:
      chats:   (userId, url)
      entries: (userId, chatUrl, timestamp)

# Priority 2: Archive Fidelity

- [ ] Fix #archiveView right-padding mismatch
- [ ] Fix codeblock, table, code font-size, and model-response UI issues
- [ ] Restore action buttons in #archiveView where safe/useful
- [ ] Archive chat name should update top chat bar

# Priority 3: Sidebar Product Features

- [ ] Add delete button for archived chats
- [ ] Add selection checkboxes for bulk delete
- [ ] Clean up sidebar CSS / mobile rules
- [ ] Verify behavior with Gemini Activity ON

# Future
- [ ] token counter (there are only chatgpt ones rn, there is a market gap)
- [ ] Search bar over plaintext DB content
- [ ] Vertical timeline jumping to each <user-query>
- [ ] Folder organization
- [ ] Drag/mouse-down bulk selection
