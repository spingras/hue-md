;;; hue-markdown-spec-test.el --- Spec token fixture for hue-markdown-mode -*- lexical-binding: t; -*-

;;; Commentary:
;; Runs `hue-markdown-fontify-buffer' on every example of spec/spec.json and
;; compares its overlays with spec/tokens.json, the tokens of the JavaScript
;; parser.  Run in batch mode with:
;;   emacs -Q --batch -L . -l hue-markdown-mode.el -l hue-markdown-spec-test.el -f ert-run-tests-batch-and-exit
;;
;; How overlays become tokens:
;;   span        an opening delimiter overlay, the text overlay that starts
;;               where it ends, and the closing brace
;;   box-border  a box line overlay (priority 10) that is not an interior line,
;;               without trailing space (top and bottom look the same)
;;   box-side    a side overlay (priority 15)
;; Compared: positions only.  The fixture also has diff spans, key caps,
;; progress bars and task markers; the mode does not color them, so they
;; count as differences.
;;
;; The examples that differ are in spec-fixture.known.json.  When that file
;; exists, the test fails if the list of differing examples changes.  To write
;; the file, run the command above with HUE_UPDATE_KNOWN=1 in the environment.

;;; Code:

(require 'ert)
(require 'cl-lib)
(require 'json)
(require 'hue-markdown-mode)

(defconst hue-markdown-spec-test--dir
  (file-name-directory (or load-file-name buffer-file-name))
  "Directory of this file.")

(defconst hue-markdown-spec-test--spec-dir
  (expand-file-name "../../spec/" hue-markdown-spec-test--dir)
  "Directory of spec.json and tokens.json.")

(defconst hue-markdown-spec-test--known-file
  (expand-file-name "spec-fixture.known.json" hue-markdown-spec-test--dir)
  "File with the examples that differ from the parser.")

(defun hue-markdown-spec-test--read-json (file)
  "Read FILE as UTF-8 JSON: objects as alists, arrays as lists."
  (with-temp-buffer
    (let ((coding-system-for-read 'utf-8))
      (insert-file-contents file))
    (goto-char (point-min))
    (json-parse-buffer :object-type 'alist :array-type 'list
                       :null-object nil :false-object nil)))

(defun hue-markdown-spec-test--key (kind start end)
  "Comparison key of a token of KIND from START to END (code points, from 0)."
  (format "%s@%d-%d"
          (if (member kind '("box-top" "box-bottom")) "box-border" kind)
          start end))

(defun hue-markdown-spec-test--expected (tokens)
  "Sorted keys of the fixture TOKENS of one example."
  (sort (mapcar (lambda (tk)
                  (hue-markdown-spec-test--key (alist-get 'kind tk)
                                               (alist-get 'start tk)
                                               (alist-get 'end tk)))
                tokens)
        #'string<))

(defun hue-markdown-spec-test--actual (markdown)
  "Sorted keys of the tokens that `hue-markdown-fontify-buffer' makes in MARKDOWN."
  (with-temp-buffer
    (insert markdown)
    (hue-markdown-fontify-buffer)
    (let* ((ovs (cl-remove-if-not (lambda (o) (overlay-get o 'hue-markdown))
                                  (overlays-in (point-min) (point-max))))
           (prio (lambda (o) (or (overlay-get o 'priority) 0)))
           (delim-p (lambda (o) (eq (overlay-get o 'face) 'hue-markdown-delimiter-face)))
           (keys nil))
      (dolist (o ovs)
        (let ((p (funcall prio o))
              (s (overlay-start o))
              (e (overlay-end o)))
          (cond
           ((funcall delim-p o)
            (let ((text (cl-find-if (lambda (x)
                                      (and (not (funcall delim-p x))
                                           (>= (funcall prio x) 20)
                                           (= (overlay-start x) e)))
                                    ovs)))
              ;; Buffer positions start at 1; the closing brace follows the text.
              (when text
                (push (hue-markdown-spec-test--key "span" (1- s) (overlay-end text)) keys))))
           ((= p 15)
            (push (hue-markdown-spec-test--key "box-side" (1- s) (1- e)) keys))
           ((= p 10)
            (unless (cl-find-if (lambda (x) (and (= (funcall prio x) 15)
                                                 (= (overlay-start x) s)))
                                ovs)
              (let ((end e))
                (while (and (> end s) (memq (char-before end) '(?\s ?\t)))
                  (setq end (1- end)))
                (push (hue-markdown-spec-test--key "box-top" (1- s) (1- end)) keys)))))))
      (sort (delete-dups keys) #'string<))))

(ert-deftest hue-markdown-test-spec-fixture ()
  "Compare the overlays with the parser's tokens for every spec example."
  (let* ((examples (hue-markdown-spec-test--read-json
                    (expand-file-name "spec.json" hue-markdown-spec-test--spec-dir)))
         (fixture (hue-markdown-spec-test--read-json
                   (expand-file-name "tokens.json" hue-markdown-spec-test--spec-dir)))
         (passed 0)
         (total 0)
         (differences nil))
    (cl-loop for ex in examples
             for fx in fixture
             do (let* ((want (hue-markdown-spec-test--expected (alist-get 'tokens fx)))
                       (got (hue-markdown-spec-test--actual (alist-get 'markdown ex)))
                       (missing (sort (cl-set-difference want got :test #'string=) #'string<))
                       (extra (sort (cl-set-difference got want :test #'string=) #'string<)))
                  (setq total (1+ total))
                  (if (or missing extra)
                      (push `((example . ,(alist-get 'example ex))
                              (file . ,(alist-get 'file ex))
                              (number . ,(alist-get 'number ex))
                              (missing . ,(vconcat missing))
                              (extra . ,(vconcat extra)))
                            differences)
                    (setq passed (1+ passed)))))
    (setq differences (nreverse differences))
    (message "emacs-hue: %d/%d spec examples match the parser" passed total)
    (when (equal (getenv "HUE_UPDATE_KNOWN") "1")
      (let ((coding-system-for-write 'utf-8))
        (with-temp-file hue-markdown-spec-test--known-file
          (insert (json-encode
                   `((port . "emacs-hue")
                     (note . "Examples where hue-markdown-fontify-buffer makes other Hue tokens than the JavaScript parser finds. Box top and bottom lines compare as one kind; styles are not compared.")
                     (passed . ,passed)
                     (total . ,total)
                     (differences . ,(vconcat differences))))
                  "\n"))))
    (should (> total 0))
    (when (file-exists-p hue-markdown-spec-test--known-file)
      (let ((known (hue-markdown-spec-test--read-json hue-markdown-spec-test--known-file)))
        (should (equal (mapcar (lambda (d) (alist-get 'example d)) (alist-get 'differences known))
                       (mapcar (lambda (d) (alist-get 'example d)) differences)))))))

(provide 'hue-markdown-spec-test)
;;; hue-markdown-spec-test.el ends here
