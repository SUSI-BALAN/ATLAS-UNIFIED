import { describe, expect, it } from 'vitest';
import { approvedRepositoryUrl, safeSegment, trustedSender } from '../packages/security/src/index';
import { repositorySchema, themeSchema } from '../packages/validation/src/index';
describe('untrusted repository input', () => {
  it.each(['http://github.com/a/b','https://github.com:443/a/b','https://x@github.com/a/b','https://github.com.evil.test/a/b','https://127.0.0.1/a/b','https://github.com/a/../b','https://github.com/a/%2e%2e/b','https://github.com/a/b?x=1','https://github.com/a/b#x','https://github.com/a\\b/c','https://github.com/a/CON','file:///a/b'])('rejects %s', value => expect(approvedRepositoryUrl(value)).toBe(false));
  it.each(['https://github.com/team/repo','https://gitlab.com/team/subgroup/repo','https://codeberg.org/team/repo.git'])('allows %s',value => expect(approvedRepositoryUrl(value)).toBe(true));
  it.each(['..','CON.txt','nul','COM1','a:b','/root','a\\b','name.'])('rejects segment %s',value => expect(safeSegment(value)).toBe(false));
  it('preserves source identity and unknown clone metadata', () => {
    const fixture = {schemaVersion:1,provider:'gitlab',host:'gitlab.com',externalId:'fixture-42',namespace:'group/subgroup',name:'sample',canonicalUrl:'https://gitlab.com/group/subgroup/sample',cloneUrl:null};
    expect(repositorySchema.parse(JSON.parse(JSON.stringify(fixture)))).toEqual(fixture);
    expect(repositorySchema.safeParse({...fixture,provider:'github'}).success).toBe(false);
    expect(repositorySchema.safeParse({...fixture,cloneUrl:'https://github.com/other/repo'}).success).toBe(false);
  });
});
describe('IPC policy', () => {
  it('accepts only the exact main frame and owned web contents', () => {
    expect(trustedSender(1,1,true,'atlas://app/index.html')).toBe(true);
    expect(trustedSender(2,1,true,'atlas://app/index.html')).toBe(false);
    expect(trustedSender(1,1,false,'atlas://app/index.html')).toBe(false);
    for (const url of ['https://evil.test','atlas://app/index.html?x','atlas://other/index.html','file:///index.html']) expect(trustedSender(1,1,true,url)).toBe(false);
  });
  it('rejects malformed preference payloads', () => {
    for (const value of [null,{},['dark'],'system','dark;exec']) expect(themeSchema.safeParse(value).success).toBe(false);
    expect(themeSchema.parse('light')).toBe('light');
  });
});
