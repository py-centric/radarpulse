# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-12-10

### Added
- GA v1.0.0 release

### Fixed
- C901 complexity violation in `create_app` function (refactored to module-level handlers)
- Type checker (`ty`) import-not-found error for `bpy` module in Blender scene generator

