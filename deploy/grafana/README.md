# Terral log monitoring (Grafana + Elasticsearch)

`dashboards/terral-logging.json` is a Grafana dashboard for the Pino JSON logs
emitted by `src/lib/logger.ts` and `src/middleware/rbac.ts`.

## Field contract the dashboard expects

The app already emits these fields per log line (production = raw JSON to stdout):

| Field        | Type   | Notes                                                  |
| ------------ | ------ | ------------------------------------------------------ |
| `level`      | number | Pino numeric: 20 debug, 30 info, 40 warn, 50 error     |
| `time`       | number | epoch **ms** — this is the dashboard's time field      |
| `msg`        | string | `request started` / `request completed` / `*error`     |
| `requestId`  | string | per-request UUID                                       |
| `env`        | string | `dev` / `test` / `prod` (dashboard `$env` variable)    |
| `method`     | string | only on `request started`                              |
| `url`        | string | only on `request started`                              |
| `userId`     | string | only on `request started`                              |
| `role`       | string | only on `request started` (dashboard `$role` variable) |
| `statusCode` | number | on `request completed` / error logs                    |
| `durationMs` | number | on `request completed` / error logs                    |
| `err.code`   | string | on domain/unhandled error logs (Pino err serializer)   |

Terms aggregations use the `.keyword` sub-field (ES dynamic-mapping default).
If you apply an explicit mapping, keep `url`, `role`, `env`, `userId`,
`err.code` as `keyword` (or `text` + `.keyword`).

## Prerequisite: ship the logs (currently MISSING)

Nothing forwards these logs to Elasticsearch yet. The containers use the Docker
`json-file` driver, so the simplest path is Filebeat tailing the Docker socket.

`filebeat.yml`:

```yaml
filebeat.autodiscover:
  providers:
    - type: docker
      hints.enabled: true
      templates:
        - condition:
            contains:
              docker.container.image: terral
          config:
            - type: container
              paths:
                - /var/lib/docker/containers/${data.docker.container.id}/*.log

processors:
  # Pino lines are JSON inside the Docker "log" field — parse them out.
  - decode_json_fields:
      fields: ["message"]
      target: ""
      overwrite_keys: true
  # Map Pino's epoch-ms `time` to the event timestamp.
  - timestamp:
      field: time
      layouts: ["UNIX_MS"]
      test: ["1718068634521"]
  - drop_fields:
      fields: ["agent", "ecs", "input", "host", "docker"]
      ignore_missing: true

output.elasticsearch:
  hosts: ["${ELASTICSEARCH_HOSTS:http://elasticsearch:9200}"]
  index: "terral-logs-%{[env]:unknown}-%{+yyyy.MM.dd}"

setup.template.name: "terral-logs"
setup.template.pattern: "terral-logs-*"
setup.ilm.enabled: false
```

Run it alongside the app (add to the relevant `deploy/<env>/docker-compose.*.yml`):

```yaml
filebeat:
  image: docker.elastic.co/beats/filebeat:8.15.0
  user: root
  command: ["--strict.perms=false"]
  volumes:
    - ./filebeat.yml:/usr/share/filebeat/filebeat.yml:ro
    - /var/lib/docker/containers:/var/lib/docker/containers:ro
    - /var/run/docker.sock:/var/run/docker.sock:ro
  environment:
    ELASTICSEARCH_HOSTS: http://elasticsearch:9200
```

This writes daily indices `terral-logs-<env>-YYYY.MM.dd`.

## Grafana data source

The dashboard is pinned to a data source named **`elasticsearch-enggi`**
(referenced by name). It must be an Elasticsearch data source configured with:

- **Index name / pattern:** `terral-logs-*`
- **Time field name:** `time`
- **ES version:** 8.x

If you rename the data source, update the `"datasource"` references in
`dashboards/terral-logging.json` (find/replace `elasticsearch-enggi`).

## Import the dashboard

1. Grafana → Dashboards → New → Import → upload `dashboards/terral-logging.json`.
2. No data-source prompt appears — it resolves `elasticsearch-enggi` by name.

The `$env` and `$role` dashboard variables populate from `env.keyword` /
`role.keyword` term values once data is flowing.

> If you cannot give Filebeat the Docker socket/log mount, the alternative is a
> direct Pino → ES transport (`pino-elasticsearch`) wired in `src/lib/logger.ts`,
> but that couples log delivery to the app process. Filebeat is the
> lower-risk default.
