# Block Linkage Rules

## Introduction

Use block linkage rules to show or hide an entire block, including its fields and action buttons.


![20251029112218](https://static-docs.nocobase.com/20251029112218.png)



![20251029112338](https://static-docs.nocobase.com/20251029112338.png)


> **Note**: NocoBase runs an **ACL permission check** before evaluating block linkage rules. Only users with permission to view the block can see it. For those users, the block is visible by default unless a rule hides it.

### Controlling Blocks with Global Variables

**Block linkage rules** support the use of global variables to dynamically control the content displayed in blocks, allowing users with different roles and permissions to see and interact with customized data views. For example, in an order management system, although different roles (such as administrators, sales staff, and finance personnel) all have permission to view orders, the fields and action buttons each role needs to see may differ. By configuring global variables, you can flexibly adjust the displayed fields, action buttons, and even data sorting and filtering rules based on the user's role, permissions, or other conditions.

#### Specific Use Cases:

- **Role and Permission Control**: Control the visibility or editability of certain fields based on the permissions of different roles. For example, sales staff can only view basic order information, while finance personnel can view payment details.
- **Personalized Views**: Customize different block views for different departments or teams, ensuring that each user only sees content relevant to their work, thereby improving efficiency.
- **Action Permission Management**: Control the display of action buttons using global variables. For example, some roles may only be able to view data, while others can perform actions like modifying or deleting.

### Controlling Blocks with Contextual Variables

Use contextual variables such as "Current record", "Current form", and "Current popup record" to decide when a block appears.

Example: The "Order Opportunity Information" block is displayed only when the order status is "Paid".


![20251029114022](https://static-docs.nocobase.com/20251029114022.png)


For more information on linkage rules, see [Linkage Rules](/interface-builder/linkage-rule).