---
'@nocobase/app-plugin-auth-ldap': patch
'@nocobase/app-plugin-user-sync': patch
---

Adding a sync source always shows the list of authenticators. Without an available one it says so and what to do, and one that another source uses is listed with the name of that source instead of being left out. The connection settings of an LDAP source are one per line, without gaps between them. The result of testing a connection is shown beside the button.

Reading the lists of sources and of the history again, such as while a source is written, no longer shows a loading line above the table. Edit in the menu of a source and View in the menu of a sync are no longer underlined.

The result filter of the history shows its options and the chosen results as the same coloured labels as the list.

Add source moved from the page header to the top right of the list of sources. The refresh buttons of both lists are gone: a list is read again when it is opened, and the sources also while one is written.
