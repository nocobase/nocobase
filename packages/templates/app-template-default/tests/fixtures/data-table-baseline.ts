/**
 * The structure `DataTable` rendered before the `views`, `conditions` and `searchBox` extension points existed, as
 * `tests/client/data-table.test.tsx` serializes it: elements, classes, roles, ARIA state, widths and text. A table that
 * passes none of those props must keep rendering exactly this. Kept as plain strings rather than a Vitest snapshot so
 * the comparison does not depend on snapshot state, which is missing when the test runs from a copied template.
 * Update an entry only for a change that is meant to alter every table.
 */
export const dataTableBaseline: Readonly<Record<string, string>> = {
  'pages, sorts and selects as before': `<div class="flex flex-col gap-4">
  <div class="flex flex-wrap items-center gap-2" data-slot="data-table-toolbar">
    <div class="flex min-w-0 flex-1 basis-40 md:max-w-sm">
      <input aria-label="Search tickets">
    <button type="button"> Status
    <span class="ml-auto hidden text-sm text-muted-foreground md:inline" data-slot="data-table-summary">
      <span> 23 tickets
  <div class="relative overflow-hidden rounded-lg border">
    <div class="relative w-full overflow-x-auto" data-slot="table-container">
      <table class="w-full caption-bottom text-sm" data-slot="table">
        <thead class="[&_tr]:border-b" data-slot="table-header">
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <th aria-sort="none" class="h-10 px-2 text-left align-middle font-medium whitespace-nowrap text-foreground [&:has([role=checkbox])]:pr-0" colspan="1" data-slot="table-head">
              <div class="flex items-center gap-2">
                <button aria-expanded="false" aria-haspopup="menu" class="group/button inline-flex shrink-0 items-center justify-center border border-transparent bg-clip-padding font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-sm in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5 -ml-3 h-8" data-slot="dropdown-menu-trigger" type="button">
                  <span> Code
                  <svg class="lucide lucide-chevrons-up-down">
                    <path>
                    <path>
            <th aria-sort="descending" class="h-10 px-2 text-left align-middle font-medium whitespace-nowrap text-foreground [&:has([role=checkbox])]:pr-0" colspan="1" data-slot="table-head">
              <div class="flex items-center gap-2">
                <button aria-expanded="false" aria-haspopup="menu" class="group/button inline-flex shrink-0 items-center justify-center border border-transparent bg-clip-padding font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-sm in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5 -ml-3 h-8" data-slot="dropdown-menu-trigger" type="button">
                  <span> Title
                  <svg class="lucide lucide-arrow-down">
                    <path>
                    <path>
            <th class="h-10 px-2 text-left align-middle font-medium whitespace-nowrap text-foreground [&:has([role=checkbox])]:pr-0" colspan="1" data-slot="table-head"> Status
        <tbody class="[&_tr:last-child]:border-0" data-slot="table-body">
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> T-13
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Ticket 13
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Closed
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> T-12
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Ticket 12
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Open
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> T-11
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Ticket 11
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Open
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> T-10
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Ticket 10
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Closed
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> T-09
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Ticket 9
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Open
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> T-08
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Ticket 8
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Open
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> T-07
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Ticket 7
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Closed
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> T-06
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Ticket 6
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Open
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> T-05
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Ticket 5
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Open
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> T-04
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Ticket 4
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Closed
  <p class="text-sm text-muted-foreground md:hidden">
    <span> 23 tickets
  <div data-slot="data-table-footer">
    <div class="flex flex-wrap items-center justify-between gap-4 px-2">
      <div class="flex-1 text-sm text-muted-foreground"> 0 of 23 row(s) selected.
      <div class="flex min-w-0 flex-wrap items-center justify-end gap-x-6 gap-y-3 lg:gap-x-8">
        <div class="flex shrink-0 items-center gap-2">
          <p class="text-sm font-medium whitespace-nowrap"> Rows per page
          <button aria-expanded="false" aria-haspopup="listbox" aria-label="Rows per page" class="flex items-center justify-between gap-1.5 rounded-lg border border-input bg-transparent py-2 pr-2 pl-2.5 text-sm whitespace-nowrap transition-colors outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-placeholder:text-muted-foreground data-[size=default]:h-8 data-[size=sm]:h-7 data-[size=sm]:rounded-[min(var(--radius-md),10px)] *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-1.5 dark:bg-input/30 dark:hover:bg-input/50 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 w-[70px] shrink-0" data-slot="select-trigger" role="combobox" type="button">
            <span class="flex flex-1 text-left" data-slot="select-value"> 10
            <svg aria-hidden="true" class="lucide lucide-chevron-down pointer-events-none size-4 text-muted-foreground"> ▼
              <path>
          <input aria-hidden="true">
        <div class="shrink-0 text-sm font-medium whitespace-nowrap tabular-nums"> Page 2 of 3
        <div class="flex shrink-0 items-center gap-2">
          <button class="group/button shrink-0 items-center justify-center border bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50 size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg hidden lg:flex" data-slot="button" type="button">
            <span class="sr-only"> Go to first page
            <svg class="lucide lucide-chevrons-left">
              <path>
              <path>
          <button class="group/button inline-flex shrink-0 items-center justify-center border bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50 size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg" data-slot="button" type="button">
            <span class="sr-only"> Go to previous page
            <svg class="lucide lucide-chevron-left">
              <path>
          <button class="group/button inline-flex shrink-0 items-center justify-center border bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50 size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg" data-slot="button" type="button">
            <span class="sr-only"> Go to next page
            <svg class="lucide lucide-chevron-right">
              <path>
          <button class="group/button shrink-0 items-center justify-center border bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50 size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg hidden lg:flex" data-slot="button" type="button">
            <span class="sr-only"> Go to last page
            <svg class="lucide lucide-chevrons-right">
              <path>
              <path>`,
  'renders phone cards as before': `<div class="flex flex-col gap-4">
  <div class="flex flex-wrap items-center gap-2" data-slot="data-table-toolbar">
    <div class="flex min-w-0 flex-1 basis-40 md:max-w-sm">
      <input aria-label="Search tickets">
    <button aria-expanded="false" aria-haspopup="dialog" aria-label="Filters · 1" class="group/button inline-flex items-center justify-center rounded-lg border bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50 size-8 relative shrink-0" data-slot="sheet-trigger" type="button">
      <svg class="lucide lucide-funnel">
        <path>
      <span aria-hidden="true" class="absolute -top-1.5 -right-1.5 flex size-4 items-center justify-center rounded-full bg-primary text-xs font-medium text-primary-foreground tabular-nums"> 1
    <button aria-expanded="false" aria-haspopup="menu" aria-label="Sort" class="group/button inline-flex items-center justify-center rounded-lg border bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50 size-8 relative shrink-0" data-slot="dropdown-menu-trigger" type="button">
      <svg class="lucide lucide-arrow-up-down">
        <path>
        <path>
        <path>
        <path>
    <span class="ml-auto hidden text-sm text-muted-foreground md:inline" data-slot="data-table-summary">
      <span> 23 tickets
  <div class="relative">
    <ul class="flex flex-col gap-2">
      <li data-slot="data-table-card">
        <div> T-01 Ticket 1
      <li data-slot="data-table-card">
        <div> T-02 Ticket 2
      <li data-slot="data-table-card">
        <div> T-03 Ticket 3
      <li data-slot="data-table-card">
        <div> T-04 Ticket 4
      <li data-slot="data-table-card">
        <div> T-05 Ticket 5
      <li data-slot="data-table-card">
        <div> T-06 Ticket 6
      <li data-slot="data-table-card">
        <div> T-07 Ticket 7
      <li data-slot="data-table-card">
        <div> T-08 Ticket 8
      <li data-slot="data-table-card">
        <div> T-09 Ticket 9
      <li data-slot="data-table-card">
        <div> T-10 Ticket 10
  <p class="text-sm text-muted-foreground md:hidden">
    <span> 23 tickets
  <div data-slot="data-table-footer">
    <div class="flex flex-wrap items-center justify-between gap-4 px-2">
      <div class="flex-1 text-sm text-muted-foreground"> 0 of 23 row(s) selected.
      <div class="flex min-w-0 flex-wrap items-center justify-end gap-x-6 gap-y-3 lg:gap-x-8">
        <div class="flex shrink-0 items-center gap-2">
          <p class="text-sm font-medium whitespace-nowrap"> Rows per page
          <button aria-expanded="false" aria-haspopup="listbox" aria-label="Rows per page" class="flex items-center justify-between gap-1.5 rounded-lg border border-input bg-transparent py-2 pr-2 pl-2.5 text-sm whitespace-nowrap transition-colors outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-placeholder:text-muted-foreground data-[size=default]:h-8 data-[size=sm]:h-7 data-[size=sm]:rounded-[min(var(--radius-md),10px)] *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-1.5 dark:bg-input/30 dark:hover:bg-input/50 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 w-[70px] shrink-0" data-slot="select-trigger" role="combobox" type="button">
            <span class="flex flex-1 text-left" data-slot="select-value"> 10
            <svg aria-hidden="true" class="lucide lucide-chevron-down pointer-events-none size-4 text-muted-foreground"> ▼
              <path>
          <input aria-hidden="true">
        <div class="shrink-0 text-sm font-medium whitespace-nowrap tabular-nums"> Page 1 of 3
        <div class="flex shrink-0 items-center gap-2">
          <button class="group/button shrink-0 items-center justify-center border bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50 size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg hidden lg:flex" data-slot="button" disabled="" type="button">
            <span class="sr-only"> Go to first page
            <svg class="lucide lucide-chevrons-left">
              <path>
              <path>
          <button class="group/button inline-flex shrink-0 items-center justify-center border bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50 size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg" data-slot="button" disabled="" type="button">
            <span class="sr-only"> Go to previous page
            <svg class="lucide lucide-chevron-left">
              <path>
          <button class="group/button inline-flex shrink-0 items-center justify-center border bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50 size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg" data-slot="button" type="button">
            <span class="sr-only"> Go to next page
            <svg class="lucide lucide-chevron-right">
              <path>
          <button class="group/button shrink-0 items-center justify-center border bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50 size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg hidden lg:flex" data-slot="button" type="button">
            <span class="sr-only"> Go to last page
            <svg class="lucide lucide-chevrons-right">
              <path>
              <path>`,
  'renders the desktop table as before': `<div class="flex flex-col gap-4">
  <div class="flex flex-wrap items-center gap-2" data-slot="data-table-toolbar">
    <div class="flex min-w-0 flex-1 basis-40 md:max-w-sm">
      <input aria-label="Search tickets">
    <button type="button"> Status
    <span class="ml-auto hidden text-sm text-muted-foreground md:inline" data-slot="data-table-summary">
      <span> 23 tickets
  <div class="relative overflow-hidden rounded-lg border">
    <div class="relative w-full overflow-x-auto" data-slot="table-container">
      <table class="w-full caption-bottom text-sm" data-slot="table">
        <thead class="[&_tr]:border-b" data-slot="table-header">
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <th aria-sort="none" class="h-10 px-2 text-left align-middle font-medium whitespace-nowrap text-foreground [&:has([role=checkbox])]:pr-0" colspan="1" data-slot="table-head">
              <div class="flex items-center gap-2">
                <button aria-expanded="false" aria-haspopup="menu" class="group/button inline-flex shrink-0 items-center justify-center border border-transparent bg-clip-padding font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-sm in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5 -ml-3 h-8" data-slot="dropdown-menu-trigger" type="button">
                  <span> Code
                  <svg class="lucide lucide-chevrons-up-down">
                    <path>
                    <path>
            <th aria-sort="none" class="h-10 px-2 text-left align-middle font-medium whitespace-nowrap text-foreground [&:has([role=checkbox])]:pr-0" colspan="1" data-slot="table-head">
              <div class="flex items-center gap-2">
                <button aria-expanded="false" aria-haspopup="menu" class="group/button inline-flex shrink-0 items-center justify-center border border-transparent bg-clip-padding font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-sm in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5 -ml-3 h-8" data-slot="dropdown-menu-trigger" type="button">
                  <span> Title
                  <svg class="lucide lucide-chevrons-up-down">
                    <path>
                    <path>
            <th class="h-10 px-2 text-left align-middle font-medium whitespace-nowrap text-foreground [&:has([role=checkbox])]:pr-0" colspan="1" data-slot="table-head"> Status
        <tbody class="[&_tr:last-child]:border-0" data-slot="table-body">
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> T-01
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Ticket 1
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Closed
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> T-02
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Ticket 2
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Open
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> T-03
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Ticket 3
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Open
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> T-04
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Ticket 4
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Closed
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> T-05
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Ticket 5
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Open
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> T-06
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Ticket 6
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Open
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> T-07
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Ticket 7
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Closed
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> T-08
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Ticket 8
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Open
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> T-09
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Ticket 9
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Open
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> T-10
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Ticket 10
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Closed
  <p class="text-sm text-muted-foreground md:hidden">
    <span> 23 tickets
  <div data-slot="data-table-footer">
    <div class="flex flex-wrap items-center justify-between gap-4 px-2">
      <div class="flex-1 text-sm text-muted-foreground"> 0 of 23 row(s) selected.
      <div class="flex min-w-0 flex-wrap items-center justify-end gap-x-6 gap-y-3 lg:gap-x-8">
        <div class="flex shrink-0 items-center gap-2">
          <p class="text-sm font-medium whitespace-nowrap"> Rows per page
          <button aria-expanded="false" aria-haspopup="listbox" aria-label="Rows per page" class="flex items-center justify-between gap-1.5 rounded-lg border border-input bg-transparent py-2 pr-2 pl-2.5 text-sm whitespace-nowrap transition-colors outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-placeholder:text-muted-foreground data-[size=default]:h-8 data-[size=sm]:h-7 data-[size=sm]:rounded-[min(var(--radius-md),10px)] *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-1.5 dark:bg-input/30 dark:hover:bg-input/50 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 w-[70px] shrink-0" data-slot="select-trigger" role="combobox" type="button">
            <span class="flex flex-1 text-left" data-slot="select-value"> 10
            <svg aria-hidden="true" class="lucide lucide-chevron-down pointer-events-none size-4 text-muted-foreground"> ▼
              <path>
          <input aria-hidden="true">
        <div class="shrink-0 text-sm font-medium whitespace-nowrap tabular-nums"> Page 1 of 3
        <div class="flex shrink-0 items-center gap-2">
          <button class="group/button shrink-0 items-center justify-center border bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50 size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg hidden lg:flex" data-slot="button" disabled="" type="button">
            <span class="sr-only"> Go to first page
            <svg class="lucide lucide-chevrons-left">
              <path>
              <path>
          <button class="group/button inline-flex shrink-0 items-center justify-center border bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50 size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg" data-slot="button" disabled="" type="button">
            <span class="sr-only"> Go to previous page
            <svg class="lucide lucide-chevron-left">
              <path>
          <button class="group/button inline-flex shrink-0 items-center justify-center border bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50 size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg" data-slot="button" type="button">
            <span class="sr-only"> Go to next page
            <svg class="lucide lucide-chevron-right">
              <path>
          <button class="group/button shrink-0 items-center justify-center border bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50 size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg hidden lg:flex" data-slot="button" type="button">
            <span class="sr-only"> Go to last page
            <svg class="lucide lucide-chevrons-right">
              <path>
              <path>`,
  'renders the empty table as before': `<div class="flex flex-col gap-4">
  <div class="flex flex-wrap items-center gap-2" data-slot="data-table-toolbar">
    <div class="flex min-w-0 flex-1 basis-40 md:max-w-sm">
      <input aria-label="Search tickets">
    <button type="button"> Status
    <span class="ml-auto hidden text-sm text-muted-foreground md:inline" data-slot="data-table-summary">
      <span> 23 tickets
    <button class="group/button inline-flex shrink-0 items-center justify-center rounded-lg border bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50 h-8 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2" data-slot="button" type="button"> Clear filters
      <svg aria-hidden="true" class="lucide lucide-x">
        <path>
        <path>
  <div class="relative overflow-hidden rounded-lg border">
    <div class="relative w-full overflow-x-auto" data-slot="table-container">
      <table class="w-full caption-bottom text-sm" data-slot="table">
        <thead class="[&_tr]:border-b" data-slot="table-header">
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <th aria-sort="none" class="h-10 px-2 text-left align-middle font-medium whitespace-nowrap text-foreground [&:has([role=checkbox])]:pr-0" colspan="1" data-slot="table-head">
              <div class="flex items-center gap-2">
                <button aria-expanded="false" aria-haspopup="menu" class="group/button inline-flex shrink-0 items-center justify-center border border-transparent bg-clip-padding font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-sm in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5 -ml-3 h-8" data-slot="dropdown-menu-trigger" type="button">
                  <span> Code
                  <svg class="lucide lucide-chevrons-up-down">
                    <path>
                    <path>
            <th aria-sort="none" class="h-10 px-2 text-left align-middle font-medium whitespace-nowrap text-foreground [&:has([role=checkbox])]:pr-0" colspan="1" data-slot="table-head">
              <div class="flex items-center gap-2">
                <button aria-expanded="false" aria-haspopup="menu" class="group/button inline-flex shrink-0 items-center justify-center border border-transparent bg-clip-padding font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-sm in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5 -ml-3 h-8" data-slot="dropdown-menu-trigger" type="button">
                  <span> Title
                  <svg class="lucide lucide-chevrons-up-down">
                    <path>
                    <path>
            <th class="h-10 px-2 text-left align-middle font-medium whitespace-nowrap text-foreground [&:has([role=checkbox])]:pr-0" colspan="1" data-slot="table-head"> Status
        <tbody class="[&_tr:last-child]:border-0" data-slot="table-body">
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <td class="align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0 p-0" colspan="3" data-slot="table-cell">
              <div class="min-w-0">
                <div class="flex w-full min-w-0 items-center justify-center border-dashed p-6 text-center min-h-24 flex-row flex-none gap-2 rounded-none border-0 px-4 py-6 text-pretty text-card-foreground" data-slot="empty" role="status">
                  <div class="flex shrink-0 items-center justify-center [&_svg]:pointer-events-none [&_svg]:shrink-0 bg-transparent mb-0 size-4 text-muted-foreground" data-slot="empty-icon">
                    <svg aria-hidden="true" class="lucide lucide-inbox size-4">
                      <polyline>
                      <path>
                  <div class="font-heading tracking-tight text-sm font-medium text-muted-foreground" data-slot="empty-title"> No data yet
                <div class="flex w-full min-w-0 flex-col items-center gap-2.5 text-sm text-balance max-w-full px-4 pb-4 text-center" data-slot="empty-content">
                  <div class="text-sm/relaxed text-muted-foreground [&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-primary max-w-md wrap-anywhere" data-slot="empty-description"> No tickets`,
  'renders the loading table as before': `<div class="flex flex-col gap-4">
  <div class="flex flex-wrap items-center gap-2" data-slot="data-table-toolbar">
    <div class="flex min-w-0 flex-1 basis-40 md:max-w-sm">
      <input aria-label="Search tickets">
    <button type="button"> Status
    <span class="ml-auto hidden text-sm text-muted-foreground md:inline" data-slot="data-table-summary">
      <span> 23 tickets
  <div class="relative overflow-hidden rounded-lg border">
    <div class="relative w-full overflow-x-auto" data-slot="table-container">
      <table aria-busy="true" class="w-full caption-bottom text-sm" data-slot="table">
        <thead class="[&_tr]:border-b" data-slot="table-header">
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <th aria-sort="none" class="h-10 px-2 text-left align-middle font-medium whitespace-nowrap text-foreground [&:has([role=checkbox])]:pr-0" colspan="1" data-slot="table-head">
              <div class="flex items-center gap-2">
                <button aria-expanded="false" aria-haspopup="menu" class="group/button inline-flex shrink-0 items-center justify-center border border-transparent bg-clip-padding font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-sm in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5 -ml-3 h-8" data-slot="dropdown-menu-trigger" type="button">
                  <span> Code
                  <svg class="lucide lucide-chevrons-up-down">
                    <path>
                    <path>
            <th aria-sort="none" class="h-10 px-2 text-left align-middle font-medium whitespace-nowrap text-foreground [&:has([role=checkbox])]:pr-0" colspan="1" data-slot="table-head">
              <div class="flex items-center gap-2">
                <button aria-expanded="false" aria-haspopup="menu" class="group/button inline-flex shrink-0 items-center justify-center border border-transparent bg-clip-padding font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-sm in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5 -ml-3 h-8" data-slot="dropdown-menu-trigger" type="button">
                  <span> Title
                  <svg class="lucide lucide-chevrons-up-down">
                    <path>
                    <path>
            <th class="h-10 px-2 text-left align-middle font-medium whitespace-nowrap text-foreground [&:has([role=checkbox])]:pr-0" colspan="1" data-slot="table-head"> Status
        <tbody class="[&_tr:last-child]:border-0" data-slot="table-body">
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> T-01
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Ticket 1
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Closed
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> T-02
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Ticket 2
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Open
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> T-03
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Ticket 3
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Open
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> T-04
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Ticket 4
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Closed
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> T-05
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Ticket 5
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Open
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> T-06
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Ticket 6
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Open
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> T-07
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Ticket 7
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Closed
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> T-08
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Ticket 8
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Open
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> T-09
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Ticket 9
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Open
          <tr class="border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted" data-slot="table-row">
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> T-10
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Ticket 10
            <td class="p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0" data-slot="table-cell"> Closed
  <p class="text-sm text-muted-foreground md:hidden">
    <span> 23 tickets
  <div data-slot="data-table-footer">
    <div class="flex flex-wrap items-center justify-between gap-4 px-2">
      <div class="flex-1 text-sm text-muted-foreground"> 0 of 23 row(s) selected.
      <div class="flex min-w-0 flex-wrap items-center justify-end gap-x-6 gap-y-3 lg:gap-x-8">
        <div class="flex shrink-0 items-center gap-2">
          <p class="text-sm font-medium whitespace-nowrap"> Rows per page
          <button aria-expanded="false" aria-haspopup="listbox" aria-label="Rows per page" class="flex items-center justify-between gap-1.5 rounded-lg border border-input bg-transparent py-2 pr-2 pl-2.5 text-sm whitespace-nowrap transition-colors outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-placeholder:text-muted-foreground data-[size=default]:h-8 data-[size=sm]:h-7 data-[size=sm]:rounded-[min(var(--radius-md),10px)] *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-1.5 dark:bg-input/30 dark:hover:bg-input/50 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 w-[70px] shrink-0" data-slot="select-trigger" disabled="" role="combobox" type="button">
            <span class="flex flex-1 text-left" data-slot="select-value"> 10
            <svg aria-hidden="true" class="lucide lucide-chevron-down pointer-events-none size-4 text-muted-foreground"> ▼
              <path>
          <input aria-hidden="true" disabled="">
        <div class="shrink-0 text-sm font-medium whitespace-nowrap tabular-nums"> Page 1 of 3
        <div class="flex shrink-0 items-center gap-2">
          <button class="group/button shrink-0 items-center justify-center border bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50 size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg hidden lg:flex" data-slot="button" disabled="" type="button">
            <span class="sr-only"> Go to first page
            <svg class="lucide lucide-chevrons-left">
              <path>
              <path>
          <button class="group/button inline-flex shrink-0 items-center justify-center border bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50 size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg" data-slot="button" disabled="" type="button">
            <span class="sr-only"> Go to previous page
            <svg class="lucide lucide-chevron-left">
              <path>
          <button class="group/button inline-flex shrink-0 items-center justify-center border bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50 size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg" data-slot="button" disabled="" type="button">
            <span class="sr-only"> Go to next page
            <svg class="lucide lucide-chevron-right">
              <path>
          <button class="group/button shrink-0 items-center justify-center border bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50 size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg hidden lg:flex" data-slot="button" disabled="" type="button">
            <span class="sr-only"> Go to last page
            <svg class="lucide lucide-chevrons-right">
              <path>
              <path>`,
};
