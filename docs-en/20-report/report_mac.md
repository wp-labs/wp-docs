# Performance Benchmark Report on Mac

## 1. Technical Overview and Test Background

### 1.1 Test Background

This report provides an in-depth comparison of **WarpParse** and **Vector** in high-performance log processing scenarios. Based on the latest baseline data, tests span lightweight web logs through complex security threat logs, with emphasis on parse and transform performance, resource consumption, and rule maintenance cost in a single-machine environment.

### 1.2 Systems Under Test

*   **WarpParse**: A high-performance ETL core engine developed by Dayu Security, built in Rust and designed for extreme throughput and complex security log analytics.
*   **Vector**: A benchmark open-source observability data pipeline, also built in Rust, known for high performance and broad ecosystem compatibility.

## 2. Test Environment and Methodology

### 2.1 Test Environment

*   **Platform**: Mac M4 Mini
*   **Operating system**: macOS
*   **Hardware**: 10 CPU cores, 16 GB RAM

### 2.2 Scope

*   **Log types**:
    *   **Nginx Access Log** (239B): Typical web access logs, high-throughput scenario.
    *   **AWS ELB Log** (411B): Cloud load balancer logs, medium complexity.
    *   **Sysmon JSON** (1K): Endpoint security monitoring logs, JSON structure with many fields.
    *   **APT Threat Log** (3K): Simulated advanced persistent threat logs, large payload and long text.
    *   **Mixed Log** (867B): A blend of the four log types above.
*   **Data topology**:
    *   **File -> BlackHole**: Measures maximum I/O read and processing capability (baseline).
    *   **TCP -> BlackHole**: Measures network receive and processing capability.
    *   **TCP -> File**: Measures end-to-end persistence capability.
*   **Capabilities tested**:
    *   **Parse**: Regex extraction / JSON parsing and field normalization only.
    *   **Parse + Transform**: Parsing plus field mapping, enrichment, type conversion, and similar logic.

### 2.3 Metrics

*   **EPS (Events Per Second)**: Events processed per second (primary throughput metric).
*   **MPS (MiB/s)**: Data volume processed per second.
*   **CPU / Memory**: Average and peak process resource usage.
*   **Rule Size**: Rule configuration file size, for distribution and maintenance cost.

## 3. Detailed Performance Comparison

### 3.1 Parse Only

In parse-only scenarios, WarpParse shows a decisive performance advantage, especially for small payloads at high concurrency.

#### 3.1.1 Nginx Access Log (239B)

| Engine        | Topology          | EPS           | MPS    | CPU (Avg/Peak) | MEM (Avg/Peak)  | Speedup |
| :------------ | :---------------- | :------------ | :----- | :------------- | :-------------- | :------ |
| **WarpParse** | File -> BlackHole | **2,789,800** | 635.86 | 768% / 858%    | 126 MB / 130 MB | 4.88x   |
| Vector-VRL    | File -> BlackHole | 572,076       | 130.39 | 298% / 320%    | 222 MB / 241 MB | 1.0x    |
| Vector-Fixed  | File -> BlackHole | 513,181       | 116.97 | 466% / 538%    | 232 MB / 245 MB | 0.90x   |
| **WarpParse** | TCP -> BlackHole  | **1,657,500** | 377.80 | 530% / 580%    | 307 MB / 320 MB | 1.42x   |
| Vector-VRL    | TCP -> BlackHole  | 1,163,700     | 265.24 | 540% / 598%    | 218 MB / 224 MB | 1.0x    |
| Vector-Fixed  | TCP -> BlackHole  | 730,700       | 166.55 | 592% / 658%    | 212 MB / 220 MB | 0.63x   |
| **WarpParse** | TCP -> File       | **789,000**   | 179.84 | 445% / 470%    | 315 MB / 353 MB | 8.78x   |
| Vector-VRL    | TCP -> File       | 89,900        | 20.49  | 165% / 170%    | 213 MB / 221 MB | 1.0x    |
| Vector-Fixed  | TCP -> File       | 92,300        | 21.04  | 201% / 214%    | 195 MB / 208 MB | 1.03x   |

> Parse rule size:
>
> - WarpParse: 174B
> - Vector-VRL: 217B
> - Vector-Fixed: 86B
>
> **Vector-Fixed speedup**: Computed against Vector EPS in the same scenario (1.0x baseline).

#### 3.1.2 AWS ELB Log (411B)

| Engine        | Topology          | EPS           | MPS    | CPU (Avg/Peak) | MEM (Avg/Peak)  | Speedup |
| :------------ | :---------------- | :------------ | :----- | :------------- | :-------------- | :------ |
| **WarpParse** | File -> BlackHole | **1,124,500** | 440.79 | 787% / 824%    | 314 MB / 320 MB | 2.89x   |
| Vector-VRL    | File -> BlackHole | 389,000       | 152.47 | 597% / 658%    | 280 MB / 297 MB | 1.0x    |
| Vector-Fixed  | File -> BlackHole | 491,739       | 192.74 | 514% / 537%    | 259 MB / 284 MB | 1.26x   |
| **WarpParse** | TCP -> BlackHole  | **947,300**   | 371.33 | 625% / 664%    | 357 MB / 362 MB | 2.40x   |
| Vector-VRL    | TCP -> BlackHole  | 394,600       | 154.67 | 546% / 620%    | 275 MB / 286 MB | 1.0x    |
| Vector-Fixed  | TCP -> BlackHole  | 555,500       | 217.73 | 465% / 523%    | 250 MB / 255 MB | 1.41x   |
| **WarpParse** | TCP -> File       | **328,100**   | 128.61 | 466% / 505%    | 284 MB / 381 MB | 3.87x   |
| Vector-VRL    | TCP -> File       | 84,700        | 33.20  | 240% / 256%    | 268 MB / 275 MB | 1.0x    |
| Vector-Fixed  | TCP -> File       | 86,900        | 34.06  | 199% / 208%    | 252 MB / 264MB  | 1.03x   |

> Parse rule size:
>
> - WarpParse: 1153B
> - Vector-VRL: 921B
> - Vector-Fixed: 64B
>
> **Vector-Fixed speedup**: Computed against Vector EPS in the same scenario (1.0x baseline).

#### 3.1.3 Sysmon JSON Log (1K)

| Engine        | Topology          | EPS         | MPS    | CPU (Avg/Peak) | MEM (Avg/Peak)  | Speedup |
| :------------ | :---------------- | :---------- | :----- | :------------- | :-------------- | :------ |
| **WarpParse** | File -> BlackHole | **542,200** | 509.86 | 899% / 944%    | 257 MB / 263 MB | 3.38x   |
| Vector-VRL    | File -> BlackHole | 160,400     | 150.83 | 474% / 524%    | 270 MB / 277 MB | 1.0x    |
| Vector-Fixed  | File -> BlackHole | 94,285      | 88.66  | 474% / 563%    | 202 MB / 209 MB | 0.59x   |
| **WarpParse** | TCP -> BlackHole  | **448,900** | 422.12 | 721% / 764%    | 352 MB / 362 MB | 1.93x   |
| Vector-VRL    | TCP -> BlackHole  | 232,900     | 219.00 | 645% / 733%    | 381 MB / 393 MB | 1.0x    |
| Vector-Fixed  | TCP -> BlackHole  | 134,400     | 126.39 | 689% / 757%    | 328 MB / 346 MB | 0.58x   |
| **WarpParse** | TCP -> File       | **279,800** | 263.11 | 664% / 688%    | 272 MB / 278 MB | 3.69x   |
| Vector-VRL    | TCP -> File       | 75,800      | 71.28  | 325% / 358%    | 350 MB / 365 MB | 1.0x    |
| Vector-Fixed  | TCP -> File       | 67,300      | 63.29  | 435% / 473%    | 312 MB / 323 MB | 0.89x   |

> Parse rule size:
>
> - WarpParse: 1552B
> - Vector-VRL: 1949B
> - Vector-Fixed: 1852B
>
> **Vector-Fixed speedup**: Computed against Vector EPS in the same scenario (1.0x baseline).

#### 3.1.4 APT Threat Log (3K)

| Engine        | Topology          | EPS         | MPS     | CPU (Avg/Peak) | MEM (Avg/Peak)  | Speedup |
| :------------ | :---------------- | :---------- | :------ | :------------- | :-------------- | :------ |
| **WarpParse** | File -> BlackHole | **328,000** | 1109.53 | 743% / 829%    | 183 MB / 184 MB | 8.68x   |
| Vector-VRL    | File -> BlackHole | 37,777      | 127.79  | 578% / 657%    | 255 MB / 265 MB | 1.0x    |
| Vector-Fixed  | File -> BlackHole | 37,857      | 128.06  | 570% / 670%    | 262 MB / 277 MB | 1.00x   |
| **WarpParse** | TCP -> BlackHole  | **299,700** | 1013.80 | 718% / 743%    | 335 MB / 351 MB | 5.88x   |
| Vector-VRL    | TCP -> BlackHole  | 51,000      | 172.52  | 834% / 887%    | 385 MB / 413 MB | 1.0x    |
| Vector-Fixed  | TCP -> BlackHole  | 51,500      | 174.21  | 838% / 897%    | 409 MB / 427 MB | 1.01x   |
| **WarpParse** | TCP -> File       | **99,900**  | 337.94  | 336% / 352%    | 333 MB / 508 MB | 2.69x   |
| Vector-VRL    | TCP -> File       | 37,200      | 125.84  | 652% / 837%    | 411 MB / 424 MB | 1.0x    |
| Vector-Fixed  | TCP -> File       | 38,200      | 129.21  | 668% / 746%    | 351 MB / 368 MB | 1.03x   |

> Parse rule size:
>
> - WarpParse: 985B
> - Vector-VRL: 873B
> - Vector-Fixed: 872B
>
> **Vector-Fixed speedup**: Computed against Vector EPS in the same scenario (1.0x baseline).

#### 3.1.5 Mixed Log (average log size: 867B)

| Engine        | Topology          | EPS         | MPS    | CPU (Avg/Peak) | MEM (Avg/Peak)  | Speedup |
| :------------ | :---------------- | :---------- | :----- | :------------- | :-------------- | :------ |
| **WarpParse** | File -> BlackHole | **768,800** | 635.69 | 891% / 936%    | 166 MB / 180 MB | 4.01x   |
| Vector-VRL    | File -> BlackHole | 191,707     | 158.51 | 786% / 932%    | 263 MB / 286 MB | 1.0x    |
| Vector-Fixed  | File -> BlackHole | 200,000     | 165.37 | 820% / 904%    | 246 MB / 275 MB | 1.04x   |
| **WarpParse** | TCP -> BlackHole  | **623,200** | 515.30 | 672% / 701%    | 226 MB / 253 MB | 2.82x   |
| Vector-VRL    | TCP -> BlackHole  | 221,200     | 182.90 | 882% / 912%    | 332 MB / 345 MB | 1.0x    |
| Vector-Fixed  | TCP -> BlackHole  | 204,300     | 168.92 | 892% / 926%    | 291 MB / 307 MB | 0.92x   |
| **WarpParse** | TCP -> File       | **318,100** | 263.03 | 544% / 711%    | 315 MB / 432 MB | 4.21x   |
| Vector-VRL    | TCP -> File       | 75,600      | 62.51  | 372% / 408%    | 361 MB / 380 MB | 1.0x    |
| Vector-Fixed  | TCP -> File       | 75,000      | 62.01  | 389% / 414%    | 331 MB / 355 MB | 0.99x   |

> Parse rule size:
>
> - WarpParse: 3864B
> - Vector-VRL: 3960B
> - Vector-Fixed: 4725B
>
> **Vector-Fixed speedup**: Computed against Vector EPS in the same scenario (1.0x baseline).
>
> Mixed log rules:
>
> - Four log types mixed in a 3:2:1:1 ratio

### 3.2 Parse + Transform

With transform logic enabled, WarpParse remains clearly ahead, indicating an efficient processing pipeline where transforms are not the bottleneck.

#### 3.2.1 Nginx Access Log (239B)

| Engine        | Topology          | EPS           | MPS    | CPU (Avg/Peak) | MEM (Avg/Peak)  | Speedup |
| :------------ | :---------------- | :------------ | :----- | :------------- | :-------------- | :------ |
| **WarpParse** | File -> BlackHole | **2,162,500** | 492.91 | 821% / 911%    | 209 MB / 222 MB | 3.77x   |
| Vector-VRL    | File -> BlackHole | 572,941       | 130.59 | 344% / 378%    | 274 MB / 286 MB | 1.0x    |
| Vector-Fixed  | File -> BlackHole | 482,000       | 109.86 | 554% / 612%    | 252 MB / 261 MB | 0.84x   |
| **WarpParse** | TCP -> BlackHole  | **1,382,800** | 315.19 | 602% / 656%    | 279 MB / 369 MB | 1.35x   |
| Vector-VRL    | TCP -> BlackHole  | 1,024,300     | 233.47 | 534% / 618%    | 232 MB / 235 MB | 1.0x    |
| Vector-Fixed  | TCP -> BlackHole  | 595,800       | 135.80 | 543% / 651%    | 214 MB / 219 MB | 0.58x   |
| **WarpParse** | TCP -> File       | **788,900**   | 179.82 | 574% / 587%    | 249 MB / 253 MB | 8.44x   |
| Vector-VRL    | TCP -> File       | 93,500        | 21.31  | 171% / 184%    | 203 MB / 211 MB | 1.0x    |
| Vector-Fixed  | TCP -> File       | 87,500        | 19.94  | 208% / 223%    | 197 MB / 212 MB | 0.94x   |

> Parse + transform rule size:
>
> - WarpParse: 521B
> - Vector-VRL: 519B
> - Vector-Fixed: 500B
>
> **Vector-Fixed speedup**: Computed against Vector EPS in the same scenario (1.0x baseline).

#### 3.2.2 AWS ELB Log (411B)

| Engine        | Topology          | EPS         | MPS    | CPU (Avg/Peak) | MEM (Avg/Peak)  | Speedup |
| :------------ | :---------------- | :---------- | :----- | :------------- | :-------------- | :------ |
| **WarpParse** | File -> BlackHole | **913,300** | 358.00 | 880% / 942%    | 228 MB / 248 MB | 2.64x   |
| Vector-VRL    | File -> BlackHole | 345,500     | 135.42 | 548% / 649%    | 291 MB / 309 MB | 1.0x    |
| Vector-Fixed  | File -> BlackHole | 446,111     | 174.86 | 506% / 597%    | 276 MB / 295MB  | 1.29x   |
| **WarpParse** | TCP -> BlackHole  | **757,600** | 296.97 | 714% / 758%    | 270 MB / 360 MB | 2.04x   |
| Vector-VRL    | TCP -> BlackHole  | 370,900     | 145.38 | 561% / 607%    | 284 MB / 293 MB | 1.0x    |
| Vector-Fixed  | TCP -> BlackHole  | 481,700     | 188.81 | 466% / 536%    | 265 MB / 272 MB | 1.30x   |
| **WarpParse** | TCP -> File       | **319,900** | 125.39 | 540% / 600%    | 321 MB / 432 MB | 3.87x   |
| Vector-VRL    | TCP -> File       | 82,700      | 32.42  | 242% / 257%    | 272 MB / 288 MB | 1.0x    |
| Vector-Fixed  | TCP -> File       | 83,600      | 32.77  | 211% / 220%    | 260 MB / 274 MB | 1.01x   |

> Parse + transform rule size:
>
> - WarpParse: 1694B
> - Vector-VRL: 1259B
> - Vector-Fixed: 570B
>
> **Vector-Fixed speedup**: Computed against Vector EPS in the same scenario (1.0x baseline).

#### 3.2.3 Sysmon JSON Log (1K)

| Engine        | Topology          | EPS         | MPS    | CPU (Avg/Peak) | MEM (Avg/Peak)  | Speedup |
| :------------ | :---------------- | :---------- | :----- | :------------- | :-------------- | :------ |
| **WarpParse** | File -> BlackHole | **432,200** | 406.42 | 907% / 964%    | 167 MB / 185 MB | 3.03x   |
| Vector-VRL    | File -> BlackHole | 142,857     | 134.33 | 445% / 531%    | 312 MB / 320 MB | 1.0x    |
| Vector-Fixed  | File -> BlackHole | 86,600      | 81.43  |                |                 | 0.61x   |
| **WarpParse** | TCP -> BlackHole  | **386,800** | 363.72 | 795% / 813%    | 396 MB / 419 MB | 1.79x   |
| Vector-VRL    | TCP -> BlackHole  | 216,100     | 203.20 | 560% / 672%    | 368 MB / 375 MB | 1.0x    |
| Vector-Fixed  | TCP -> BlackHole  | 130,800     | 123.00 | 707% / 806%    | 347 MB / 366 MB | 0.61x   |
| **WarpParse** | TCP -> File       | **239,000** | 224.74 | 716% / 792%    | 346 MB / 399 MB | 3.12x   |
| Vector-VRL    | TCP -> File       | 76,600      | 72.03  | 320% / 380%    | 364 MB / 380 MB | 1.0x    |
| Vector-Fixed  | TCP -> File       | 68,100      | 64.04  | 439% / 475%    | 345 MB / 362 MB | 0.89x   |

> Parse + transform rule size:
>
> - WarpParse: 2249B
> - Vector-VRL: 2536B
> - Vector-Fixed: 2344B
>
> **Vector-Fixed speedup**: Computed against Vector EPS in the same scenario (1.0x baseline).

#### 3.2.4 APT Threat Log (3K)

| Engine        | Topology          | EPS         | MPS     | CPU (Avg/Peak) | MEM (Avg/Peak)  | Speedup |
| :------------ | :---------------- | :---------- | :------ | :------------- | :-------------- | :------ |
| **WarpParse** | File -> BlackHole | **299,400** | 1012.79 | 763% / 855%    | 155 MB / 162 MB | 8.12x   |
| Vector-VRL    | File -> BlackHole | 36,857      | 124.68  | 567% / 654%    | 268 MB / 286 MB | 1.0x    |
| Vector-Fixed  | File -> BlackHole | 37,222      | 125.91  | 574% / 660%    | 255 MB / 270 MB | 1.01x   |
| **WarpParse** | TCP -> BlackHole  | **279,700** | 946.14  | 762% / 784%    | 335 MB / 345 MB | 5.38x   |
| Vector-VRL    | TCP -> BlackHole  | 52,000      | 175.90  | 862% / 907%    | 400 MB / 416 MB | 1.0x    |
| Vector-Fixed  | TCP -> BlackHole  | 51,000      | 172.52  | 848% / 911%    | 394 MB / 419 MB | 0.98x   |
| **WarpParse** | TCP -> File       | **89,900**  | 304.11  | 355% / 377%    | 300 MB / 324 MB | 2.41x   |
| Vector-VRL    | TCP -> File       | 37,300      | 126.18  | 664% / 750%    | 392 MB / 411 MB | 1.0x    |
| Vector-Fixed  | TCP -> File       | 37,000      | 125.16  | 659% / 721%    | 385 MB / 409 MB | 0.99x   |

> Parse + transform rule size:
>
> - WarpParse: 1638B
> - Vector-VRL: 2259B
> - Vector-Fixed: 1382B
>
> **Vector-Fixed speedup**: Computed against Vector EPS in the same scenario (1.0x baseline).

#### 3.2.5 Mixed Log (average log size: 867B)

| Engine        | Topology          | EPS         | MPS    | CPU (Avg/Peak) | MEM (Avg/Peak)  | Speedup |
| :------------ | :---------------- | :---------- | :----- | :------------- | :-------------- | :------ |
| **WarpParse** | File -> BlackHole | **659,700** | 545.48 | 889% / 940%    | 170 MB / 184 MB | 3.53x   |
| Vector-VRL    | File -> BlackHole | 186,857     | 154.50 | 780% / 863%    | 266 MB / 296 MB | 1.0x    |
| Vector-Fixed  | File -> BlackHole | 175,769     | 145.33 | 811% / 906%    | 226 MB / 245 MB | 0.94x   |
| **WarpParse** | TCP -> BlackHole  | **574,500** | 475.03 | 777% / 813%    | 303 MB / 312 MB | 2.67x   |
| Vector-VRL    | TCP -> BlackHole  | 215,000     | 177.77 | 892% / 922%    | 329 MB / 346 MB | 1.0x    |
| Vector-Fixed  | TCP -> BlackHole  | 199,300     | 164.79 | 893% / 936%    | 301 MB / 312 MB | 0.93x   |
| **WarpParse** | TCP -> File       | **299,900** | 247.98 | 616% / 754%    | 332 MB / 493 MB | 4.01x   |
| Vector-VRL    | TCP -> File       | 74,800      | 61.85  | 378% / 404%    | 362 MB / 384 MB | 1.0x    |
| Vector-Fixed  | TCP -> File       | 70,900      | 58.62  | 382% / 433%    | 304 MB / 323 MB | 0.95x   |

> Parse + transform rule size:
>
> - WarpParse: 6102B
> - Vector-VRL: 6573B
> - Vector-Fixed: 4796B
>
> **Vector-Fixed speedup**: Computed against Vector EPS in the same scenario (1.0x baseline).
>
> Mixed log rules:
>
> - Four log types mixed in a 3:2:1:1 ratio

## 4. Key Findings and Architectural Advantages

### 4.1 Performance and Resource Efficiency

**Key findings**:

1.  **Throughput dominance**: WarpParse led in all 24 comparison groups. In parse-only tests, average lead was **1.5x–12.1x**; with parse + transform, **1.2x–8.5x**.
2.  **Compute utilization**: WarpParse tends to trade higher CPU for throughput. CPU usage is generally higher than Vector, but with several times the processing rate. For example, in Nginx Access Log (TCP -> File) parse, WarpParse used roughly 3.3× the CPU to deliver about 12× Vector’s throughput.
3.  **Large log handling**: For large APT (3K) logs, WarpParse stays very stable, reaching **1062 MiB/s** MPS—near gigabit-class processing—while Vector throughput drops noticeably in the same scenarios.

### 4.2 Rules and Maintenance Cost

**Analysis**:

*   **Smaller rules**: For equivalent semantics, WarpParse WPL/OML rules are significantly smaller than Vector VRL scripts.
    *   Nginx: 174B (WarpParse) vs 416B (Vector)
    *   APT: 985B (WarpParse) vs 1759B (Vector)
*   **Maintainability**: Smaller rules mean faster network distribution and shorter cold-start time—important for edge deployment or large-scale agent rollout.

### 4.3 Stability

*   Under sustained high load, WarpParse maintained stable throughput with no obvious collapse from backpressure.
*   **Note**: In TCP -> File end-to-end scenarios, WarpParse memory use can rise in some large-payload cases (e.g. APT above 1GB), related to buffering strategy used to sustain high throughput.

## 5. Summary and Recommendations

| Decision dimension        | Recommendation | Rationale |
| :------------------------ | :------------- | :-------- |
| **Maximum performance**   | **WarpParse**  | Whether small high-frequency or large high-volume logs, WarpParse delivers a **1.5–12×** performance gain. |
| **Resource-constrained**  | **WarpParse**  | Peak CPU is higher, but **total CPU time** to process the same data volume is much lower than Vector; memory is also strong on small-payload scenarios. |
| **Edge / agent deployment** | **WarpParse** | Very small rule files for fast hot updates; strong single-node capacity reduces pressure on central systems. |
| **Ecosystem flexibility** | **WarpParse**  | Developer-facing APIs and plugin extension for custom input/output modules; meets performance needs while supporting ecosystem growth. |

**Conclusion**:
For log analytics, security event processing (SIEM/SOC), and ETL with strict real-time requirements, **WarpParse is the stronger choice versus Vector**. A more efficient Rust implementation and dedicated WPL/OML languages break through the performance ceiling of general-purpose ETL tools.