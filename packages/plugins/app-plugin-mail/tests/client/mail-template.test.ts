import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  htmlToPlainText,
  interpolateMailTemplate,
  renderMailTemplate,
  sanitizeMailHtml,
} from '../../client/lib/mail-template.js';

describe('mail template rendering', () => {
  it('preserves exact font sizes while removing other inline CSS', () => {
    expect(sanitizeMailHtml('<font size="7">Legacy</font>')).toBe(
      '<font style="font-size: 48px;">Legacy</font>',
    );
    expect(
      sanitizeMailHtml(
        '<font style="font-size:12px;color:red">Small</font><span style="font-size:14px;background-image:url(https://example.com/track)">Body</span><span style="font-size:999px">Invalid</span>',
      ),
    ).toBe(
      '<font style="font-size: 12px;">Small</font><span style="font-size: 14px;">Body</span><span>Invalid</span>',
    );
  });

  it('resolves nested record values while preserving unknown placeholders', () => {
    expect(
      interpolateMailTemplate(
        'Hello {{record.customer.name}}, order {{record.number}} / {{missing}}',
        {
          record: { customer: { name: 'Ada' }, number: 42 },
        },
      ),
    ).toBe('Hello Ada, order 42 / {{missing}}');
  });

  it('escapes bound HTML values and removes unsafe markup', () => {
    const rendered = renderMailTemplate(
      {
        subject: 'Hello {{record.name}}',
        text: 'Hello {{record.name}}',
        html: '<p onclick="steal()">Hello <strong>{{record.name}}</strong></p><script>steal()</script>',
      },
      { record: { name: '<img src=x onerror=steal()>' } },
    );

    expect(rendered.subject).toBe('Hello <img src=x onerror=steal()>');
    expect(rendered.html).toBe(
      '<p>Hello <strong>&lt;img src=x onerror=steal()&gt;</strong></p>',
    );
  });

  it('blocks prototype traversal and unsafe links', () => {
    expect(
      interpolateMailTemplate('{{record.__proto__.secret}}', {
        record: {},
      }),
    ).toBe('{{record.__proto__.secret}}');
    expect(
      sanitizeMailHtml(
        '<a href="javascript:alert(1)" target="_blank">open</a>',
      ),
    ).toBe('<a target="_blank" rel="noopener noreferrer">open</a>');
  });

  it('keeps supported rich text controls while removing unsafe attributes and images', () => {
    expect(
      sanitizeMailHtml(
        '<h2>Title</h2><font size="5">Large</font><img src="https://example.com/image.png" alt="Preview" onerror="steal()"><img src="javascript:alert(1)"><div class="nocobase-mail-signature" data-extra="removed">Sign</div>',
      ),
    ).toBe(
      '<h2>Title</h2><font size="5">Large</font><img src="https://example.com/image.png" alt="Preview"><img><div class="nocobase-mail-signature">Sign</div>',
    );
  });

  describe('hostile markup', () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('drops form subtrees whose named controls would shadow DOM traversal', () => {
      const html =
        '<p>Before</p><form><input name="children"><input name="children"><img src="x" onerror="alert(1)"><script>alert(2)</script></form><p>After</p>';
      expect(sanitizeMailHtml(html)).toBe('<p>Before</p><p>After</p>');
      expect(htmlToPlainText(html)).toBe('Before\nAfter');
    });

    it.each([
      '<form><input name="children"></form>',
      '<form><input name="attributes"></form>',
      '<div><form id="f"><input name="attributes"><input name="removeAttribute"></form></div>',
      '<img name="querySelectorAll"><img name="body"><p>Text</p>',
    ])('sanitizes %s without throwing', (html) => {
      expect(() => sanitizeMailHtml(html)).not.toThrow();
      expect(() => htmlToPlainText(html)).not.toThrow();
      expect(sanitizeMailHtml(html)).not.toMatch(/<form|<input|name=/u);
    });

    it('removes SVG and MathML content whose tag names are lowercase', () => {
      expect(
        sanitizeMailHtml(
          '<p>Keep</p><svg><script>alert(1)</script><style>*{}</style><a href="javascript:alert(1)">x</a></svg><math><mi xlink:href="javascript:alert(1)">y</mi><style><img src=x onerror=alert(1)></style></math>',
        ),
        // The parser moves the <img> out of MathML; it arrives as plain HTML.
      ).toBe('<p>Keep</p><img>');
    });

    it('parses without touching the App document', () => {
      const createElement = vi.spyOn(document, 'createElement');
      htmlToPlainText('<p>Hi</p><img src="https://tracker.example/pixel.gif">');
      sanitizeMailHtml('<img src="https://tracker.example/pixel.gif">');
      expect(createElement).not.toHaveBeenCalled();
    });

    it('keeps no image on the App host, whatever its path, scheme or port', () => {
      expect(
        sanitizeMailHtml(
          `<img src="/api/mail/attachments/upload-1"><img src="/api/mail/accounts/a1/messages/m1/attachments/att-1"><img src="/api/users:destroy"><img src="${location.origin}/api/mail/attachments/upload-1"><img src="https://${location.hostname}:8443/api/me"><img src="//evil.example/x.png"><img src="cid:logo@example.com"><img src="https://cdn.example/a.png">`,
        ),
      ).toBe(
        '<img><img><img><img><img><img><img src="cid:logo@example.com"><img src="https://cdn.example/a.png">',
      );
    });
  });
});
