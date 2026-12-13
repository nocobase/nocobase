# Field Linkage Rules

## Introduction

Use field linkage rules to change how fields behave in response to user actions. You can configure these rules in the following components.

- [Form Block](/interface-builder/blocks/data-blocks/form)
- [Details Block](/interface-builder/blocks/data-blocks/details)
- [Sub-form](/interface-builder/fields/specific/sub-form)

## Usage Instructions

### **Form Block**

In a Form block, you can use conditions to control how fields behave.

- **Control field visibility (show/hide)**: Decide whether the current field is displayed based on the values of other fields.
- **Set field as required**: Dynamically set a field as required or not required under specific conditions.
- **Assign value**: Automatically assign a value to a field based on conditions.
- **Execute specified JavaScript**: Write JavaScript according to business requirements.

### **Details Block**

In a Details block, you typically use linkage rules to show or hide fields.


![20251029114859](https://static-docs.nocobase.com/20251029114859.png)


## Property Linkage

### Assign Value

When you mark an order as supplementary, the rule sets its status to 'Pending Review'.


![20251029115348](https://static-docs.nocobase.com/20251029115348.png)


### Required

Make the order amount field required when the order status is 'Paid'.


![20251029115031](https://static-docs.nocobase.com/20251029115031.png)


### Show/Hide

Show the payment account and total amount only for orders with the status 'Pending Payment'.


![20251030223710](https://static-docs.nocobase.com/20251030223710.png)



![20251030223801](https://static-docs.nocobase.com/20251030223801.gif)