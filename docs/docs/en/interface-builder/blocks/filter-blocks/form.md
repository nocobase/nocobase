# Filter Form

## Introduction

Use a filter form to narrow the records shown in blocks such as tables, charts, and lists.

## How to Use

In this example, a filter form lets you search a table of users by nickname.

![20251031163036_rec_](https://static-docs.nocobase.com/20251031163036_rec_.gif)

Set up both blocks on the same page.

1. Enable **Edit Mode** and add a "Filter form" block and a "Table" block.
![20251031163525_rec_](https://static-docs.nocobase.com/20251031163525_rec_.gif)
2. Add the "Nickname" field to both the table block and the filter form block.
![20251031163932_rec_](https://static-docs.nocobase.com/20251031163932_rec_.gif)
3. Enter a nickname in the filter form and apply the filter to the table.
![20251031163036_rec_](https://static-docs.nocobase.com/20251031163036_rec_.gif)

## Advanced Usage

You can connect a filter to several blocks or add custom fields to the form.

### Connecting Multiple Blocks

To filter a list and a table by the same nickname, connect the existing filter field to the list as well.

1. Open "Connect fields" for the "Nickname" field in the filter form.
![20251031170300](https://static-docs.nocobase.com/20251031170300.png)
2. Add the list block on the page as a target.
![20251031170718](https://static-docs.nocobase.com/20251031170718.png)
3. Select the "Nickname" field in the list block. You can select more than one field.
![20251031171039](https://static-docs.nocobase.com/20251031171039.png)
4. Save the configuration and try filtering both blocks.
![20251031171209_rec_](https://static-docs.nocobase.com/20251031171209_rec_.gif)

### Connecting Chart Blocks

Reference: [Page Filters and Linkage](../../../data-visualization/guide/filters-and-linkage.md)

### Custom Fields

Use "Custom fields" to create a filter with your own options. This example uses a single select field.

1. Click the "Custom fields" option to open the configuration interface.
![20251031173833](https://static-docs.nocobase.com/20251031173833.png)
2. Fill in the field title, select "Single select" in "Field type", and configure the options.
![20251031174857_rec_](https://static-docs.nocobase.com/20251031174857_rec_.gif)
3. Manually connect the custom field to the fields you want to filter in the target blocks.
![20251031181957_rec_](https://static-docs.nocobase.com/20251031181957_rec_.gif)
4. Select an option in the filter form to test the filter.
![20251031182235_rec_](https://static-docs.nocobase.com/20251031182235_rec_.gif)

Currently supported field types include:

- Single Line Text
- Number
- Date
- Single select
- Radio Group
- Checkbox group
- Association

#### Association (Custom Relationship Field)

Use "Association" to filter by related records. For example, filter orders by "Customer" or tasks by "Assignee".

Configuration options:

- **Target Collection**: Specifies which collection to load selectable records from.
- **Title Field**: Used as display text in the dropdown options and selected tags (such as name or title).
- **Value Field**: Used as the actual submitted filter value, usually a primary key field (such as `id`).
- **Allow Multiple**: When enabled, multiple records can be selected at once.
- **Operator**: Defines how filter conditions are matched (see "Operator" below).

Recommended configuration:

1. Choose a highly readable field for **Title Field** (e.g., "Name") to avoid affecting usability with raw IDs.
2. Prioritize the primary key field for **Value Field** to ensure stable and unique filtering.
3. Usually disable **Allow Multiple** for single-select scenarios, and enable it with an appropriate **Operator** for multi-select scenarios.

#### Operator

**Operator** determines how the filter form compares the value you enter with the value in the target block’s field.

### Collapse

Add a collapse button to fold and expand the filter form content, saving page space.

![20251031182743](https://static-docs.nocobase.com/20251031182743.png)

Supported configurations:

![20251031182849](https://static-docs.nocobase.com/20251031182849.png)

- **Rows to show when collapsed**: Sets the number of form field rows displayed in the collapsed state.
- **Default collapsed**: When enabled, the filter form is displayed in the collapsed state by default.