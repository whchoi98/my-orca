// CLOUDFRONT-scope WAF web ACL for the Orca distribution. CloudFront web ACLs must live in
// us-east-1, so this is its own stack there; pass its WebAclArn output to OrcaStack with
// -c webAclArn=<arn>. It adds per-IP rate limiting and the AWS IP reputation list, which matters
// most when -c allowNativeClients=true lets WebSocket upgrades past the password gate.
import * as cdk from 'aws-cdk-lib';
import * as wafv2 from 'aws-cdk-lib/aws-wafv2';
import { Construct } from 'constructs';

export interface OrcaEdgeWafStackProps extends cdk.StackProps {
  /** Requests per IP per 5 minutes before WAF blocks that IP (default 2000). */
  readonly rateLimit?: number;
}

export class OrcaEdgeWafStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: OrcaEdgeWafStackProps = {}) {
    super(scope, id, props);
    if (this.region !== 'us-east-1' && !cdk.Token.isUnresolved(this.region)) {
      throw new Error('OrcaEdgeWafStack must be deployed to us-east-1 (CloudFront web ACLs are global)');
    }
    const rateLimit = props.rateLimit ?? 2000;
    const metric = (name: string): wafv2.CfnWebACL.VisibilityConfigProperty => ({
      cloudWatchMetricsEnabled: true, sampledRequestsEnabled: true, metricName: name,
    });
    const acl = new wafv2.CfnWebACL(this, 'WebAcl', {
      name: `${id}-acl`,
      scope: 'CLOUDFRONT',
      defaultAction: { allow: {} },
      visibilityConfig: metric(`${id}-acl`),
      rules: [
        {
          name: 'AwsIpReputation',
          priority: 0,
          overrideAction: { none: {} },
          statement: { managedRuleGroupStatement: { vendorName: 'AWS', name: 'AWSManagedRulesAmazonIpReputationList' } },
          visibilityConfig: metric('AwsIpReputation'),
        },
        {
          name: 'PerIpRateLimit',
          priority: 1,
          action: { block: {} },
          statement: { rateBasedStatement: { limit: rateLimit, aggregateKeyType: 'IP', evaluationWindowSec: 300 } },
          visibilityConfig: metric('PerIpRateLimit'),
        },
      ],
    });
    new cdk.CfnOutput(this, 'WebAclArn', { value: acl.attrArn, description: 'Pass to OrcaStack as -c webAclArn=<value>' });
  }
}
