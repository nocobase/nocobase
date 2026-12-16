---
'@nocobase/app-plugin-organization': minor
---

Show each department's full path from the root in business department choices and labels, so departments with the same name can be told apart. The department source endpoints now return the names of every ancestor in `path`, including ancestors the user cannot choose, without their IDs or any other detail. `DepartmentSelect` shows full paths in its options, chosen values and chips, `DepartmentLabel` shows the full path by default (`format='name'` keeps the short name), and `DepartmentFilterTree` names the ancestors of a top-level department without offering them. From the keyboard, ArrowDown on the last loaded option of `DepartmentSelect` now loads the next page without leaving the field.
