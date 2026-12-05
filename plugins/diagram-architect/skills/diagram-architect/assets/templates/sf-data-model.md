# Template: sf-data-model

Copy this diagram code into Diagram Studio, or adapt it. See ../../references/diagram-types.md for when to use it.

```text
title: Partner Programme — Salesforce Data Model
description: Standard and custom objects supporting partner onboarding and deal registration.
type: erd
level: L4
notation: salesforce
legend: salesforce = Standard object
legend: purple = Custom object

Account [color: salesforce, icon: building-2] {
  Id id pk
  Name text
  Partner_Tier__c picklist
}
Contact [color: salesforce, icon: contact] {
  Id id pk
  AccountId lookup fk
  Email email
}
Opportunity [color: salesforce, icon: handshake] {
  Id id pk
  AccountId lookup fk
  Deal_Registration__c lookup fk
}
Deal_Registration__c [color: purple, icon: badge-check] {
  Id id pk
  Partner_Account__c lookup fk
  Status__c picklist
  External_Id__c text unique
}
Registration_Product__c [color: purple, icon: package] {
  Id id pk
  Deal_Registration__c md fk
  Product__c lookup fk
}
Account.Id < Contact.AccountId [rel: lookup]: has
Account.Id < Opportunity.AccountId [rel: lookup]
Account.Id < Deal_Registration__c.Partner_Account__c [rel: lookup]: registers
Deal_Registration__c.Id < Opportunity.Deal_Registration__c [rel: lookup, optional]: converts to
Deal_Registration__c.Id < Registration_Product__c.Deal_Registration__c [rel: master-detail]: includes
```
