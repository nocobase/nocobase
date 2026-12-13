# Set Data Scope

## Introduction

An association field’s data scope filters the records users can select from the target collection.

## Usage Instructions


![20251028211328](https://static-docs.nocobase.com/20251028211328.png)


### Static value

Example: Only non-deleted products can be selected for association.

> The field list contains fields from the target collection of the association field.


![20251028211434](https://static-docs.nocobase.com/20251028211434.png)


### Variable value

Example: Only products whose service date is later than the order date can be selected for association.


![20251028211727](https://static-docs.nocobase.com/20251028211727.png)


For more information about variables, see [Variables](/interface-builder/variables)

### Association Field Linkage

To make the choices in one association field depend on another, use the other field’s value in the data scope.

For example, the Orders collection has a One-to-Many field called "Opportunity Product" and a Many-to-One field called "Opportunity". The Opportunity Product collection also has a Many-to-One field called "Opportunity". In the order form, filter "Opportunity Product" by the selected "Opportunity" so users can choose only products linked to that opportunity.


![20251028212943](https://static-docs.nocobase.com/20251028212943.png)



![20240422154145](https://static-docs.nocobase.com/20240422154145.png)



![20251028213408](https://static-docs.nocobase.com/20251028213408.gif)