#!/usr/bin/env -S bun
import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { cmdOut } from './lib/cmd.js'
import { cookieByHost } from './lib/cookie.js'
import { PUBLIC_DIR, SITE_ROOT } from './lib/dir.js'

const ATOMGIT_ORG = 'anydb',
  GITHUB_ORG = 'anydb-run',
  ATOMGIT_WEB = 'https://atomgit.com',
  ATOMGIT_API = 'https://web-api.atomgit.com',
  GITHUB_WEB = 'https://github.com',
  UA = 'Mozilla/5.0',
  DEFAULT_ICON = join(PUBLIC_DIR, 'web-app-manifest-512x512.png'),
  CLI_EXIT_ERR = 1,
  assertOk = (ok, label, status, detail = '') => {
    if (!ok) {
      throw new Error(label + ' HTTP ' + status + (detail ? ': ' + detail : ''))
    }
  },
  attrByName = (tag, name) => {
    const match = tag.match(
      new RegExp('(?:^|\\s)' + name + '=(?:"([^"]*)"|\'([^\']*)\')', 'i')
    )
    return match ? (match[1] ?? match[2] ?? '') : ''
  },
  atomgitReq = async (
    auth,
    path,
    referer,
    method = 'GET',
    body = undefined
  ) => {
    const { cookie, token } = auth,
      res = await fetch(ATOMGIT_API + path, {
        method,
        headers: {
          cookie,
          authorization: 'Bearer ' + token,
          origin: ATOMGIT_WEB,
          referer,
          accept: 'application/json',
          'content-type': 'application/json',
          'user-agent': UA
        },
        body: body ? JSON.stringify(body) : undefined
      }),
      text = await res.text(),
      json =
        text.startsWith('{') || text.startsWith('[') ? JSON.parse(text) : null
    return { ok: res.ok, status: res.status, json, text }
  },
  atomgitAuth = () => {
    const [cookie_li, cookie] = cookieByHost('atomgit.com'),
      token =
        cookie_li.find((item) => item.name === 'GITCODE_ACCESS_TOKEN')?.value ??
        ''
    if (!token)
      throw new Error('missing GITCODE_ACCESS_TOKEN in Chrome cookies')
    return { cookie, token }
  },
  atomgitUpload = async (auth, org, png_buf) => {
    const referer = ATOMGIT_WEB + '/' + org + '/setting/base',
      sign = await atomgitReq(auth, '/api/v1/obs/image', referer, 'POST', {
        object_key: '/' + org + '/setting/base/logo.png',
        file_type: 'png',
        is_avatar: false,
        content_type: 'image/png'
      })
    assertOk(sign.ok, 'atomgit obs sign', sign.status, sign.text.slice(0, 200))
    const data_map = sign.json?.data?.data ?? sign.json?.data ?? sign.json,
      [put_url, meta] = Object.entries(data_map)[0] ?? []
    if (!put_url || !meta) throw new Error('atomgit obs sign empty payload')
    const put_res = await fetch(put_url, {
      method: 'PUT',
      headers: {
        'Content-Type': meta['Content-Type'] ?? 'image/png',
        'x-obs-acl': meta['x-obs-acl'] ?? 'public-read'
      },
      body: png_buf
    })
    assertOk(put_res.ok, 'atomgit obs put', put_res.status)
    const raw_cdn = meta['cdn-img-addr'] ?? ''
    if (!raw_cdn) throw new Error('atomgit obs missing cdn-img-addr')
    return raw_cdn.startsWith('http') ? raw_cdn : 'https://' + raw_cdn
  },
  githubProfileMeta = async (cookie, org) => {
    const profile_url =
        GITHUB_WEB + '/organizations/' + org + '/settings/profile',
      res = await fetch(profile_url, {
        headers: { cookie, 'user-agent': UA }
      })
    assertOk(res.ok, 'github org profile', res.status)
    const html = await res.text(),
      block = html.match(
        /<file-attachment[^>]*data-upload-policy-url="[^"]*"[^>]*>[\s\S]{0,600}/i
      )?.[0]
    if (!block) throw new Error('github avatar upload form not found')
    const policy_url = attrByName(block, 'data-upload-policy-url'),
      owner_id = attrByName(block, 'data-alambic-owner-id'),
      owner_type = attrByName(block, 'data-alambic-owner-type'),
      csrf_tag =
        block.match(/<input[^>]*js-data-upload-policy-url-csrf[^>]*>/i)?.[0] ??
        '',
      policy_csrf = attrByName(csrf_tag, 'value')
    if (!policy_url || !owner_id || !policy_csrf) {
      throw new Error('github avatar upload metadata incomplete')
    }
    return { profile_url, policy_url, owner_id, owner_type, policy_csrf }
  },
  githubCropForm = async (cookie, asset_id) => {
    const res = await fetch(GITHUB_WEB + '/settings/avatars/' + asset_id, {
      headers: { cookie, 'user-agent': UA }
    })
    assertOk(res.ok, 'github crop page', res.status)
    const html = await res.text(),
      form_match = html.match(
        /<form[^>]*action="(\/settings\/avatars\/[^"]*)"[^>]*>([\s\S]*?)<\/form>/i
      )
    if (!form_match) throw new Error('github avatar crop form not found')
    const [, action, body_html] = form_match,
      input_li = body_html.match(/<input\b[^>]*>/gi) ?? [],
      field_map = {}
    input_li.forEach((tag) => {
      const name = attrByName(tag, 'name')
      if (name) field_map[name] = attrByName(tag, 'value')
    })
    return { action, field_map }
  }

export const atomgitIconSet = async (
    org = ATOMGIT_ORG,
    icon_path = DEFAULT_ICON
  ) => {
    const [cli_code, cli_out, cli_err] = cmdOut([
      'ag-cli',
      'api',
      '/orgs/' + org
    ])
    if (cli_code !== 0) {
      throw new Error(
        'ag-cli failed (' + CLI_EXIT_ERR + '): ' + (cli_err || cli_out).trim()
      )
    }
    const auth = atomgitAuth(),
      png_buf = await readFile(icon_path),
      cdn_url = await atomgitUpload(auth, org, png_buf),
      referer = ATOMGIT_WEB + '/' + org + '/setting/base',
      group_res = await atomgitReq(auth, '/api/v2/groups/' + org, referer)
    assertOk(
      group_res.ok,
      'atomgit group get',
      group_res.status,
      group_res.text.slice(0, 200)
    )
    const payload = { ...group_res.json, avatar: cdn_url, orgId: org }
    delete payload.audit_fields
    let put_res = await atomgitReq(
      auth,
      '/api/v2/groups/' + org,
      referer,
      'PUT',
      payload
    )
    if (!put_res.ok) {
      put_res = await atomgitReq(
        auth,
        '/api/v2/groups/' + org + '/risk',
        referer,
        'PUT',
        payload
      )
    }
    assertOk(
      put_res.ok,
      'atomgit group update',
      put_res.status,
      put_res.text.slice(0, 200)
    )
    const updated = put_res.json?.data ?? put_res.json
    return {
      org,
      cdn_url,
      avatar: updated?.avatar ?? '',
      audit_li: updated?.audit_fields ?? []
    }
  },
  githubIconSet = async (org = GITHUB_ORG, icon_path = DEFAULT_ICON) => {
    const [cli_code, cli_out, cli_err] = cmdOut([
      'gh',
      'api',
      '/orgs/' + org,
      '--jq',
      '.id'
    ])
    if (cli_code !== 0) {
      throw new Error(
        'gh failed (' + CLI_EXIT_ERR + '): ' + (cli_err || cli_out).trim()
      )
    }
    const org_id = cli_out.trim(),
      [, cookie] = cookieByHost('github.com'),
      png_buf = await readFile(icon_path),
      { profile_url, policy_url, owner_id, owner_type, policy_csrf } =
        await githubProfileMeta(cookie, org),
      policy_form = new FormData()
    policy_form.append('authenticity_token', policy_csrf)
    policy_form.append('name', 'logo.png')
    policy_form.append('size', String(png_buf.length))
    policy_form.append('content_type', 'image/png')
    policy_form.append('owner_id', owner_id)
    policy_form.append('owner_type', owner_type)
    const policy_res = await fetch(GITHUB_WEB + policy_url, {
      method: 'POST',
      headers: {
        cookie,
        accept: 'application/json',
        'x-requested-with': 'XMLHttpRequest',
        origin: GITHUB_WEB,
        referer: profile_url,
        'user-agent': UA
      },
      body: policy_form
    })
    assertOk(policy_res.ok, 'github upload policy', policy_res.status)
    const policy = await policy_res.json(),
      upload_form = new FormData()
    Object.entries(policy.form ?? {}).forEach(([k, v]) => {
      upload_form.append(k, String(v))
    })
    upload_form.append(
      'file',
      new Blob([png_buf], { type: 'image/png' }),
      'logo.png'
    )
    const upload_headers = { ...(policy.header ?? {}), 'user-agent': UA }
    if (policy.same_origin) {
      upload_headers.cookie = cookie
      upload_headers.origin = GITHUB_WEB
      upload_headers.referer = profile_url
    }
    const upload_res = await fetch(policy.upload_url, {
      method: 'POST',
      headers: upload_headers,
      body: upload_form
    })
    assertOk(upload_res.ok, 'github upload post', upload_res.status)
    const upload_text = await upload_res.text(),
      upload_json = upload_text.startsWith('{') ? JSON.parse(upload_text) : null
    if (policy.asset_upload_url) {
      const finalize_url = policy.asset_upload_url.startsWith('http')
          ? policy.asset_upload_url
          : GITHUB_WEB + policy.asset_upload_url,
        finalize_form = new FormData()
      if (policy.asset_upload_authenticity_token) {
        finalize_form.append(
          'authenticity_token',
          policy.asset_upload_authenticity_token
        )
      }
      const finalize_res = await fetch(finalize_url, {
        method: 'PUT',
        headers: {
          cookie,
          accept: 'application/json',
          'x-requested-with': 'XMLHttpRequest',
          origin: GITHUB_WEB,
          referer: profile_url,
          'user-agent': UA
        },
        body: finalize_form
      })
      assertOk(finalize_res.ok, 'github finalize', finalize_res.status)
    }
    const asset_id = upload_json?.id ?? policy.asset?.id
    if (!asset_id) throw new Error('github upload missing asset id')
    const { action, field_map } = await githubCropForm(cookie, asset_id),
      crop_params = new URLSearchParams({
        ...field_map,
        cropped_x: '0',
        cropped_y: '0',
        cropped_width: String(upload_json?.width ?? 512),
        cropped_height: String(upload_json?.height ?? 512),
        op: 'save'
      }),
      crop_res = await fetch(GITHUB_WEB + action, {
        method: 'POST',
        headers: {
          cookie,
          origin: GITHUB_WEB,
          referer: profile_url,
          'content-type': 'application/x-www-form-urlencoded',
          'user-agent': UA
        },
        body: crop_params.toString(),
        redirect: 'manual'
      })
    assertOk(crop_res.status < 400, 'github crop save', crop_res.status)
    const [, avatar_out] = cmdOut([
      'gh',
      'api',
      '/orgs/' + org,
      '--jq',
      '.avatar_url'
    ])
    return {
      org,
      org_id,
      asset_id,
      status: crop_res.status,
      avatar_url: avatar_out.trim()
    }
  }

const repoIconSet = async (icon_path = DEFAULT_ICON) => {
  const [atomgit, github] = await Promise.all([
    atomgitIconSet(ATOMGIT_ORG, icon_path),
    githubIconSet(GITHUB_ORG, icon_path)
  ])
  return { atomgit, github }
}

export default repoIconSet

if (import.meta.main) {
  const icon_arg = process.argv[2],
    icon_path = icon_arg ? resolve(SITE_ROOT, icon_arg) : DEFAULT_ICON,
    { atomgit, github } = await repoIconSet(icon_path)
  console.log(
    'atomgit',
    atomgit.org,
    'avatar=' + atomgit.avatar,
    'cdn=' + atomgit.cdn_url
  )
  if (atomgit.audit_li.length) {
    console.log('atomgit audit_fields:', JSON.stringify(atomgit.audit_li))
  }
  console.log(
    'github',
    github.org,
    'status=' + github.status,
    'avatar=' + github.avatar_url
  )
}
