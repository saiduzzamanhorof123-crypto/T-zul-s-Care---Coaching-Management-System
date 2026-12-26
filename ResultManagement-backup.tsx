                    className="w-full px-3 py-2 bg-[#F0F7FF] border border-[#E5EDF5] rounded-xl text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#263445] mb-1">{t.remarks}</label>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F0F7FF] border border-[#E5EDF5] rounded-xl text-sm"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isPublished"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="rounded border-gray-300 text-[#175B9A] focus:ring-[#175B9A]"
                />
                <label htmlFor="isPublished" className="text-sm font-medium text-[#263445]">
                  {language === 'bn' ? 'à¦¤à¦•à§à¦·à¦£à¦¾à§Ž à¦ªà§à¦°à¦•à¦¾à¦¶ à¦•à¦°à§à¦¨ (Publish Result)' : 'Publish immediately'}
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#E5EDF5]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-gray-100 text-gray-700 hover:bg-gray-200"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-sm font-semibold bg-[#175B9A] text-white hover:bg-[#2688D8]"
                >
                  {t.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
