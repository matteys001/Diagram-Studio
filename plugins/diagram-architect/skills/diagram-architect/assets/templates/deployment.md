# Template: deployment

Copy this diagram code into Diagram Studio, or adapt it. See ../../references/diagram-types.md for when to use it.

```text
title: Claims Portal — AWS Deployment
description: Multi-AZ production deployment in eu-west-1.
type: deployment
level: L3
direction: right
legend: aws = AWS managed service

Users [shape: person, icon: users]
Edge [color: aws] {
  CloudFront [icon: globe, color: aws, tech: CDN]
  WAF [icon: shield, color: aws]
}
AWS eu-west-1 [color: aws, icon: cloud] {
  Production VPC [color: green, icon: network] {
    Public Subnets [color: gray] {
      Application Load Balancer [icon: split, color: aws]
    }
    Private Subnets [color: blue] {
      EKS Cluster [icon: container, color: aws, tech: 6 nodes across 3 AZs]
      Worker Pods [icon: box, tech: HPA 2–20]
    }
    Data Subnets [color: purple] {
      Aurora PostgreSQL [shape: cylinder, color: aws, tech: Multi-AZ]
      ElastiCache Redis [shape: cylinder, icon: database-zap, color: aws]
    }
  }
  S3 Documents [icon: archive, color: aws, tech: SSE-KMS]
  Secrets Manager [icon: key, color: aws]
}
Users > CloudFront: HTTPS
CloudFront > WAF
WAF > Application Load Balancer: HTTPS 443
Application Load Balancer > EKS Cluster: HTTP 8080
EKS Cluster > Aurora PostgreSQL: 5432 TLS
EKS Cluster > ElastiCache Redis: 6379
EKS Cluster --> Worker Pods: Jobs
Worker Pods > S3 Documents: PutObject
EKS Cluster ..> Secrets Manager: Fetch secrets
```
